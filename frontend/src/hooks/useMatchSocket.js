import { useCallback, useEffect, useRef, useState } from 'react';
import { chatApi, matchesApi } from '../services/api';
import { createMatchWebSocket } from '../services/websocket';
import { DEFAULT_MATCH_ID } from '../utils/constants';
import { getMessageId } from '../utils/formatters';

function normalizeList(payload, keys = []) {
  if (Array.isArray(payload)) return payload;

  for (const key of keys) {
    if (Array.isArray(payload?.[key])) {
      return payload[key];
    }
  }

  return [];
}

function normalizeMatch(payload) {
  return payload?.match ?? payload?.data ?? payload;
}

export function useMatchSocket(
  matchId = DEFAULT_MATCH_ID,
  { includeChat = true } = {}
) {
  const [match, setMatch] = useState(null);
  const [matches, setMatches] = useState([]);
  const [balls, setBalls] = useState([]);
  const [messages, setMessages] = useState([]);

  const [loading, setLoading] = useState(true);
  const [chatLoading, setChatLoading] = useState(includeChat);

  const [error, setError] = useState(null);
  const [chatError, setChatError] = useState(null);

  const [connectionStatus, setConnectionStatus] =
    useState('connecting');

  const [lastUpdated, setLastUpdated] = useState(null);

  const lastSeqRef = useRef(0);
  const wsClientRef = useRef(null);
  const sessionRef = useRef(null);
  const initializedRef = useRef(false);

  const matchRef = useRef(null);
  const ballMapRef = useRef(new Map());
  const chatVersionRef = useRef(0);
  const deletedIdsRef = useRef(new Set());

  const publishBalls = useCallback(() => {
    const snapshot = matchRef.current;

    if (!snapshot) return;

    const currentBalls = [...ballMapRef.current.values()]
      .filter((ball) =>
        ball.matchCycle === snapshot.matchCycle &&
        ball.seq <= snapshot.lastSeq
      )
      .sort((a, b) => a.seq - b.seq);

    setBalls(currentBalls);
  }, []);

  const fetchSnapshot = useCallback(async () => {
    const session = sessionRef.current;

    if (!session || session.signal.aborted) return null;

    try {
      const payload = await matchesApi.get(
        matchId,
        session.signal
      );

      if (session.signal.aborted) return null;

      const nextMatch = normalizeMatch(payload);

      if (!nextMatch) return null;

      if (
        matchRef.current &&
        nextMatch.lastSeq < matchRef.current.lastSeq
      ) {
        return matchRef.current;
      }

      matchRef.current = nextMatch;

      for (const [seq, ball] of ballMapRef.current) {
        if (ball.matchCycle < nextMatch.matchCycle) {
          ballMapRef.current.delete(seq);
        }
      }

      setMatch(nextMatch);
      publishBalls();

      setLastUpdated(new Date().toISOString());
      setError(null);

      return nextMatch;

    } catch (err) {
      if (!session.signal.aborted) {
        setError(err.message || 'Failed to load match.');
      }

      return null;
    }
  }, [matchId, publishBalls]);

  const applyBalls = useCallback((incoming) => {
    const sorted = [...incoming].sort(
      (a, b) => a.seq - b.seq
    );

    for (const ball of sorted) {
      if (!Number.isSafeInteger(ball?.seq)) continue;

      if (ball.seq <= lastSeqRef.current) continue;

      if (
        lastSeqRef.current > 0 &&
        ball.seq !== lastSeqRef.current + 1
      ) {
        break;
      }

      lastSeqRef.current = ball.seq;

      if (
        !matchRef.current ||
        ball.matchCycle >= matchRef.current.matchCycle
      ) {
        ballMapRef.current.set(ball.seq, ball);
      }
    }

    publishBalls();
  }, [publishBalls]);

  const fetchBalls = useCallback(async (since = 0) => {
    const session = sessionRef.current;

    if (!session || session.signal.aborted) return;

    try {
      const payload = await matchesApi.getBalls(
        matchId,
        since,
        session.signal
      );

      if (session.signal.aborted) return;

      const list = normalizeList(payload, ['balls', 'data']);

      applyBalls(list);

    } catch (err) {
      if (!session.signal.aborted) {
        setError(err.message || 'Failed to load deliveries.');
      }
    }
  }, [matchId, applyBalls]);

  // Optimized initial loading:
  // Fetch only the current match cycle.
  const fetchCurrentCycleBalls = useCallback(async () => {
    const session = sessionRef.current;

    if (!session || session.signal.aborted) return false;

    try {
      const payload = await matchesApi.getCurrentCycleBalls(
        matchId,
        session.signal
      );

      if (session.signal.aborted) return false;

      const list = normalizeList(payload, ['balls', 'data'])
        .sort((a, b) => a.seq - b.seq);

      if (
        list.length === 0 &&
        (!matchRef.current || matchRef.current.lastSeq > 0)
      ) {
        throw new Error(
          'Current match deliveries are unavailable. Retrying...'
        );
      }

      if (list.length > 0) {
        for (let i = 0; i < list.length; i++) {
          if (
            !Number.isSafeInteger(list[i].seq) ||
            list[i].seq <= 0 ||
            (i > 0 && list[i].seq !== list[i - 1].seq + 1)
          ) {
            throw new Error(
              'Incomplete match history. Retrying...'
            );
          }
        }

        if (lastSeqRef.current === 0) {
          lastSeqRef.current = list[0].seq - 1;
        }

        applyBalls(list);
      }

      setError(null);

      return true;

    } catch (err) {
      if (!session.signal.aborted) {
        setError(
          err.message || 'Failed to load current match deliveries.'
        );
      }

      return false;
    }
  }, [matchId, applyBalls]);

  const fetchChat = useCallback(async () => {
    if (!includeChat) return;

    const session = sessionRef.current;

    if (!session || session.signal.aborted) return;

    const version = chatVersionRef.current;

    try {
      const payload = await chatApi.getMessages(
        matchId,
        session.signal
      );

      if (session.signal.aborted) return;

      const list = normalizeList(
        payload,
        ['messages', 'data']
      );

      setMessages((prev) => {
        const source =
          version === chatVersionRef.current
            ? list
            : [...list, ...prev];

        const unique = new Map();

        for (const msg of source) {
          const id = String(getMessageId(msg) || '');

          if (!id || deletedIdsRef.current.has(id)) {
            continue;
          }

          unique.set(id, msg);
        }

        return [...unique.values()].sort(
          (a, b) =>
            new Date(a.createdAt) - new Date(b.createdAt)
        );
      });

      setChatError(null);

    } catch (err) {
      if (!session.signal.aborted) {
        setChatError(
          err.message || 'Failed to load chat history.'
        );
      }

    } finally {
      if (!session.signal.aborted) {
        setChatLoading(false);
      }
    }
  }, [matchId, includeChat]);

  const handleChatEvent = useCallback((msg) => {
    if (!msg) return;

    const id = String(getMessageId(msg) || '');

    if (!id || deletedIdsRef.current.has(id)) return;

    chatVersionRef.current++;

    setMessages((prev) => {
      if (
        prev.some(
          (item) => String(getMessageId(item)) === id
        )
      ) {
        return prev;
      }

      return [...prev, msg];
    });
  }, []);

  const handleChatDeletedEvent = useCallback((payload) => {
    const id = String(
      payload?.messageId ??
      payload?.id ??
      payload?._id ??
      ''
    );

    if (!id) return;

    chatVersionRef.current++;
    deletedIdsRef.current.add(id);

    setMessages((prev) =>
      prev.filter(
        (msg) => String(getMessageId(msg)) !== id
      )
    );
  }, []);

  const refreshAll = useCallback(async () => {
    const session = sessionRef.current;

    if (!session || session.signal.aborted) return;

    // Initial loading already handles its own retries.
    if (!initializedRef.current) return;

    setLoading(true);

    const snapshot = await fetchSnapshot();

    await Promise.all([
      fetchBalls(lastSeqRef.current),
      fetchChat()
    ]);

    if (!session.signal.aborted) {
      setLoading(false);
    }

    return snapshot;
  }, [fetchSnapshot, fetchBalls, fetchChat]);

  useEffect(() => {
    const controller = new AbortController();

    sessionRef.current = controller;

    lastSeqRef.current = 0;
    matchRef.current = null;
    initializedRef.current = false;

    ballMapRef.current.clear();
    deletedIdsRef.current.clear();

    chatVersionRef.current = 0;

    setMatch(null);
    setBalls([]);
    setMessages([]);
    setLoading(true);
    setChatLoading(includeChat);
    setConnectionStatus('connecting');
    setError(null);

    let client = null;
    let retryTimer = null;

    const initialize = async () => {
      const snapshot = await fetchSnapshot();

      if (controller.signal.aborted) return;

      // Retry if the backend is temporarily unavailable.
      if (!snapshot) {
        setLoading(false);
        setConnectionStatus('disconnected');

        retryTimer = setTimeout(initialize, 3000);
        return;
      }

      const historyLoaded = await fetchCurrentCycleBalls();

      if (controller.signal.aborted) return;

      // Avoid replaying the entire database from sequence 0
      // if the optimized history request fails.
      if (!historyLoaded) {
        setLoading(false);
        setConnectionStatus('disconnected');

        retryTimer = setTimeout(initialize, 3000);
        return;
      }

      await Promise.all([
        fetchChat(),

        matchesApi.list(controller.signal)
          .then((payload) => {
            if (!controller.signal.aborted) {
              setMatches(
                normalizeList(payload, ['matches', 'data'])
              );
            }
          })
          .catch(() => {})
      ]);

      if (controller.signal.aborted) return;

      await fetchSnapshot();

      if (controller.signal.aborted) return;

      initializedRef.current = true;

      setLoading(false);
      setConnectionStatus('connecting');

      client = createMatchWebSocket({
        matchId,

        getSince: () => lastSeqRef.current,

        onStatusChange: (status) => {
          if (!controller.signal.aborted) {
            setConnectionStatus(status);
          }
        },

        onOpen: () => {
          if (controller.signal.aborted) return;

          fetchSnapshot();

          if (includeChat) fetchChat();
        },

        onMessage: (frame) => {
          if (controller.signal.aborted || !frame) return;

          if (frame.type === 'ball') {
            const ball = frame.data;

            if (!Number.isSafeInteger(ball?.seq)) return;

            if (ball.seq <= lastSeqRef.current) return;

            if (
              lastSeqRef.current > 0 &&
              ball.seq > lastSeqRef.current + 1
            ) {
              fetchBalls(lastSeqRef.current);
            } else {
              applyBalls([ball]);
            }

            fetchSnapshot();
          }

          if (frame.type === 'chat' && includeChat) {
            handleChatEvent(frame.data);
          }

          if (frame.type === 'chat_deleted' && includeChat) {
            handleChatDeletedEvent(frame.data);
          }
        }
      });

      wsClientRef.current = client;
    };

    initialize();

    return () => {
      controller.abort();

      if (retryTimer !== null) {
        clearTimeout(retryTimer);
      }

      client?.close();

      wsClientRef.current = null;
      initializedRef.current = false;
    };

  }, [
    matchId,
    includeChat,
    fetchSnapshot,
    fetchBalls,
    fetchCurrentCycleBalls,
    fetchChat,
    applyBalls,
    handleChatEvent,
    handleChatDeletedEvent
  ]);

  const reconnect = useCallback(() => {
    wsClientRef.current?.reconnectNow();
  }, []);

  const addLocalChatMessage = useCallback((msg) => {
    handleChatEvent(msg);
  }, [handleChatEvent]);

  const removeLocalChatMessage = useCallback((messageId) => {
    handleChatDeletedEvent({ messageId });
  }, [handleChatDeletedEvent]);

  return {
    match,
    matches,
    balls,
    messages,
    loading,
    chatLoading,
    error,
    chatError,
    connectionStatus,
    lastUpdated,
    lastSeq: lastSeqRef.current,
    refreshAll,
    refreshSnapshot: fetchSnapshot,
    refreshChat: fetchChat,
    reconnect,
    addLocalChatMessage,
    removeLocalChatMessage
  };
}