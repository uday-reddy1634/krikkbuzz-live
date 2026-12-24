import {
  WS_BASE_URL,
  DEFAULT_MATCH_ID
} from '../utils/constants';

export function buildWebSocketUrl(
  matchId = DEFAULT_MATCH_ID,
  since = 0
) {
  const url = new URL(WS_BASE_URL);

  url.searchParams.set('matchId', matchId);

  url.searchParams.set(
    'since',
    String(Math.max(0, Number(since) || 0))
  );

  return url.toString();
}

export function createMatchWebSocket({
  matchId = DEFAULT_MATCH_ID,
  getSince = () => 0,
  onStatusChange,
  onOpen,
  onMessage,
  onError,
}) {
  let socket = null;
  let reconnectTimer = null;
  let watchdogTimer = null;
  let attempt = 0;
  let manuallyClosed = false;
  let hasConnectedOnce = false;
  let lastMessageTime = Date.now();

  const MAX_DELAY_MS = 15000;
  const BASE_DELAY_MS = 1000;
  const CONNECTION_TIMEOUT_MS = 20000;
  const WATCHDOG_INTERVAL_MS = 5000;

  function clearReconnectTimer() {
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
  }

  function clearWatchdog() {
    if (watchdogTimer) {
      clearInterval(watchdogTimer);
      watchdogTimer = null;
    }
  }

  function disposeSocket() {
    const currentSocket = socket;
    socket = null;

    if (!currentSocket) return;

    currentSocket.onopen = null;
    currentSocket.onmessage = null;
    currentSocket.onerror = null;
    currentSocket.onclose = null;

    if (
      currentSocket.readyState === WebSocket.OPEN ||
      currentSocket.readyState === WebSocket.CONNECTING
    ) {
      currentSocket.close();
    }
  }

  function startWatchdog() {
    clearWatchdog();

    watchdogTimer = setInterval(() => {
      if (manuallyClosed || !socket) return;

      if (
        Date.now() - lastMessageTime >
        CONNECTION_TIMEOUT_MS
      ) {
        clearWatchdog();
        disposeSocket();
        scheduleReconnect();
      }
    }, WATCHDOG_INTERVAL_MS);
  }

  function scheduleReconnect() {
    if (manuallyClosed) return;

    clearReconnectTimer();
    clearWatchdog();

    if (!navigator.onLine) {
      onStatusChange?.('disconnected');
      return;
    }

    const delay = Math.min(
      MAX_DELAY_MS,
      BASE_DELAY_MS * Math.pow(1.6, attempt)
    );

    attempt += 1;

    onStatusChange?.('reconnecting');

    reconnectTimer = setTimeout(() => {
      connect();
    }, delay);
  }

  function connect() {
    if (manuallyClosed) return;

    clearReconnectTimer();
    clearWatchdog();
    disposeSocket();

    if (!navigator.onLine) {
      onStatusChange?.('disconnected');
      return;
    }

    const since = getSince();

    onStatusChange?.(
      hasConnectedOnce ? 'reconnecting' : 'connecting'
    );

    let currentSocket;

    try {
      currentSocket = new WebSocket(
        buildWebSocketUrl(matchId, since)
      );

      socket = currentSocket;
      lastMessageTime = Date.now();

      startWatchdog();

    } catch (error) {
      onError?.(error);
      scheduleReconnect();
      return;
    }

    currentSocket.onopen = () => {
      if (
        manuallyClosed ||
        socket !== currentSocket
      ) return;

      const isReconnect = hasConnectedOnce;

      hasConnectedOnce = true;
      attempt = 0;
      lastMessageTime = Date.now();

      onStatusChange?.('connected');

      onOpen?.({
        isReconnect,
        since
      });
    };

    currentSocket.onmessage = (event) => {
      if (
        manuallyClosed ||
        socket !== currentSocket
      ) return;

      lastMessageTime = Date.now();

      let payload;

      try {
        payload = JSON.parse(event.data);
      } catch {
        return;
      }

      onMessage?.(payload);
    };

    currentSocket.onerror = (error) => {
      if (
        manuallyClosed ||
        socket !== currentSocket
      ) return;

      onError?.(error);

      clearWatchdog();
      disposeSocket();
      scheduleReconnect();
    };

    currentSocket.onclose = () => {
      if (
        manuallyClosed ||
        socket !== currentSocket
      ) return;

      socket = null;

      clearWatchdog();
      scheduleReconnect();
    };
  }

  function handleOffline() {
    if (manuallyClosed) return;

    clearReconnectTimer();
    clearWatchdog();
    disposeSocket();

    onStatusChange?.('disconnected');
  }

  function handleOnline() {
    if (manuallyClosed) return;

    reconnectNow();
  }

  function reconnectNow() {
    if (manuallyClosed) return;

    clearReconnectTimer();
    clearWatchdog();
    disposeSocket();

    attempt = 0;

    connect();
  }

  function close() {
    manuallyClosed = true;

    clearReconnectTimer();
    clearWatchdog();
    disposeSocket();

    window.removeEventListener(
      'offline',
      handleOffline
    );

    window.removeEventListener(
      'online',
      handleOnline
    );

    onStatusChange?.('disconnected');
  }

  window.addEventListener(
    'offline',
    handleOffline
  );

  window.addEventListener(
    'online',
    handleOnline
  );

  connect();

  return {
    close,
    reconnectNow,
  };
}