import confetti from 'canvas-confetti';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import {
  Radio,
  WifiOff,
  Zap,
  Sparkles,
  Flame,
} from 'lucide-react';
import { DEFAULT_MATCH_ID } from '../utils/constants';
import { useMatchSocket } from '../hooks/useMatchSocket';
import { startOfflineSimulator } from '../services/offlineSimulator';
import ScoreCard from '../components/ScoreCard';
import RecentDeliveries from '../components/RecentDeliveries';
import CommentaryFeed from '../components/CommentaryFeed';
import LiveChatPanel from '../components/LiveChatPanel';
import EmptyState from '../components/EmptyState';

import {
  ListSkeleton,
  ScoreCardSkeleton,
} from '../components/Skeletons';
// Compact cricket celebrations
function BallCelebration({
  ball,
  offline = false,
  connectionStatus,
}) {
  const previousSeq = useRef(offline ? 0 : null);

  const [celebration, setCelebration] = useState(null);

  const seq = ball?.seq;

  const event = ball?.wicket
    ? 'wicket'
    : ball?.runs === 6
      ? 'six'
      : ball?.runs === 4
        ? 'four'
        : null;

  useEffect(() => {
    if (seq === undefined) return;

    const previous = previousSeq.current;

    previousSeq.current = seq;

    setCelebration(null);

    // Do not celebrate historical deliveries
    if (previous === null || seq !== previous + 1) {
      return;
    }

    if (!offline && connectionStatus !== 'connected') {
      return;
    }

    if (!event) return;

    setCelebration({ event, seq });

    // FOUR: Full-screen confetti
    if (event === 'four') {
      confetti({
        particleCount: 120,
        spread: 110,
        startVelocity: 40,
        origin: { x: 0.5, y: 0.5 },
        colors: [
          '#22c55e',
          '#facc15',
          '#ffffff',
          '#38bdf8',
        ],
        zIndex: 100,
        disableForReducedMotion: true,
      });
    }

    // SIX: Confetti from both sides of the screen
    if (event === 'six') {
      const colors = [
        '#facc15',
        '#a855f7',
        '#ec4899',
        '#38bdf8',
        '#22c55e',
      ];

      confetti({
        particleCount: 100,
        angle: 60,
        spread: 100,
        startVelocity: 55,
        origin: { x: 0.05, y: 0.65 },
        colors,
        zIndex: 100,
        disableForReducedMotion: true,
      });

      confetti({
        particleCount: 100,
        angle: 120,
        spread: 100,
        startVelocity: 55,
        origin: { x: 0.95, y: 0.65 },
        colors,
        zIndex: 100,
        disableForReducedMotion: true,
      });
    }

    // WICKET: Red and golden confetti
    if (event === 'wicket') {
      confetti({
        particleCount: 70,
        spread: 100,
        startVelocity: 35,
        origin: { x: 0.5, y: 0.5 },
        colors: [
          '#ef4444',
          '#f97316',
          '#facc15',
          '#ffffff',
        ],
        zIndex: 100,
        disableForReducedMotion: true,
      });
    }

    // Hide the small notification after 1.5 seconds
    const timer = setTimeout(() => {
      setCelebration(null);
    }, 1500);

    return () => clearTimeout(timer);

  }, [seq, event, offline, connectionStatus]);

  if (!celebration) return null;

  const configurations = {
    wicket: {
      title: 'WICKET!',
      text: 'The batter is out!',
      emoji: '🏏',
      icon: Zap,
      style:
        'border-rose-400 bg-rose-600 text-white',
    },

    six: {
      title: 'SIX!',
      text: 'What a massive hit!',
      emoji: '🎊',
      icon: Sparkles,
      style:
        'border-amber-400 bg-amber-500 text-slate-950',
    },

    four: {
      title: 'FOUR!',
      text: 'Excellent boundary!',
      emoji: '🎉',
      icon: Flame,
      style:
        'border-emerald-400 bg-emerald-600 text-white',
    },
  };

  const config = configurations[celebration.event];
  const Icon = config.icon;

  // Small notification, independent of the scoreboard
  return createPortal(
    <div
      key={celebration.seq}
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed right-3 top-20 z-[110] sm:right-6"
    >
      <div
        className={`
          compact-ball-celebration
          ${celebration.event === 'wicket'
            ? 'compact-wicket-shake'
            : ''}
          flex w-52 max-w-[calc(100vw-1.5rem)]
          items-center gap-3 rounded-xl border
          px-3 py-2.5 shadow-xl
          ${config.style}
        `}
      >
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-black/10">
          <Icon className="h-5 w-5" />
        </div>

        <div className="min-w-0 flex-1">
          <h2 className="flex items-center gap-1.5 text-lg font-black tracking-wide">
            {config.title}

            <span aria-hidden="true">
              {config.emoji}
            </span>
          </h2>

          <p className="text-[11px] font-medium">
            {config.text}
          </p>
        </div>
      </div>
    </div>,
    document.body
  );
}

// Initial offline match state
function createOfflineMatch() {
  return {
    matchId: 'demo',
    matchCycle: 1,
    team1: 'India',
    team2: 'Australia',
    battingTeam: 'India',
    bowlingTeam: 'Australia',
    innings: 1,
    totalOvers: 20,
    runs: 0,
    wickets: 0,
    balls: 0,
    overs: '0.0',
    runRate: 0,
    lastSeq: 0,
    target: null,
    result: '',
    status: 'live',
    updatedAt: new Date().toISOString(),
  };
}

// Offline cricket simulator
function OfflineMatch({ onSwitchToLive }) {
  const [match, setMatch] = useState(createOfflineMatch);

  const [balls, setBalls] = useState([]);

  const [lastUpdated, setLastUpdated] = useState(null);

  const [restartKey, setRestartKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    startOfflineSimulator((json) => {
      if (controller.signal.aborted) return;

      const payload = JSON.parse(json);

      if (payload.type !== 'ball') return;

      setMatch(payload.match);

      setBalls((previous) => [
        ...previous.slice(-119),
        payload.data,
      ]);

      setLastUpdated(new Date().toISOString());

    }, controller.signal).catch((error) => {
      if (!controller.signal.aborted) {
        console.error(
          'Offline simulator error:',
          error
        );
      }
    });

    return () => {
      controller.abort();
    };

  }, [restartKey]);

  const restartDemo = () => {
    setMatch(createOfflineMatch());

    setBalls([]);

    setLastUpdated(null);

    setRestartKey((previous) => previous + 1);
  };

  return (
    <>
      <BallCelebration
        key={restartKey}
        ball={balls[balls.length - 1]}
        offline
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">

        <div className="space-y-4 lg:col-span-8">

          <ScoreCard
            match={match}
            connectionStatus="disconnected"
            onRefresh={restartDemo}
            onReconnect={onSwitchToLive}
            lastUpdated={lastUpdated}
          />

          <RecentDeliveries balls={balls} />

          <CommentaryFeed balls={balls} />

        </div>

        <div className="lg:col-span-4">

          <div className="card p-5 text-center">

            <WifiOff className="mx-auto mb-3 h-8 w-8 text-amber-500" />

            <h2 className="font-bold text-slate-900 dark:text-white">
              Live Fan Chat Unavailable
            </h2>

            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Chat, predictions and AI services require
              a connection to the real backend.
            </p>

            <button
              type="button"
              onClick={onSwitchToLive}
              className="btn-primary mt-4 w-full"
            >
              Switch to Live Mode
            </button>

          </div>

        </div>

      </div>
    </>
  );
}

// Backend-connected live match
function LiveMatch() {
  const {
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
    refreshAll,
    refreshChat,
    reconnect,
    addLocalChatMessage,
    removeLocalChatMessage,
  } = useMatchSocket(DEFAULT_MATCH_ID, {
    includeChat: true,
  });

  return (
    <>
      <BallCelebration
        ball={balls[balls.length - 1]}
        connectionStatus={connectionStatus}
      />

      {matches.length > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-2">

          {matches.map((m) => (
            <span
              key={m.matchId}
              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />

              {m.team1} vs {m.team2}

            </span>
          ))}

        </div>
      )}

      {loading ? (

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">

          <div className="space-y-4 lg:col-span-8">
            <ScoreCardSkeleton />

            <ListSkeleton rows={5} />
          </div>

          <div className="lg:col-span-4">
            <ListSkeleton rows={6} />
          </div>

        </div>

      ) : error && !match ? (

        <EmptyState
          variant="error"
          title="Unable to Load Live Match"
          description={error}
          actionLabel="Retry Connection"
          onAction={refreshAll}
        />

      ) : !match ? (

        <EmptyState
          title="No Active Match Found"
          description="The backend did not return a match snapshot for demo yet."
          actionLabel="Check Again"
          onAction={refreshAll}
        />

      ) : (

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">

          <div className="space-y-4 lg:col-span-8">

            <ScoreCard
              match={match}
              connectionStatus={connectionStatus}
              onRefresh={refreshAll}
              onReconnect={reconnect}
              lastUpdated={lastUpdated}
            />

            <RecentDeliveries balls={balls} />

            <CommentaryFeed balls={balls} />

          </div>
          <div className="lg:col-span-4">

            <div className="lg:sticky lg:top-20">

              <LiveChatPanel
                matchId={DEFAULT_MATCH_ID}
                messages={messages}
                loading={chatLoading}
                error={chatError}
                onRetry={refreshChat}
                onMessageSent={addLocalChatMessage}
                onMessageDeleted={
                  removeLocalChatMessage
                }
              />

            </div>

          </div>

        </div>

      )}
    </>
  );
}

// Main live match centre
export default function LiveMatchPage() {
  const [mode, setMode] = useState('live');

  return (
    <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">

        <div>

          <h1 className="flex items-center gap-2 text-xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-2xl">

            <Radio className="h-5 w-5 text-emerald-500" />

            Live Match Center

          </h1>

          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 sm:text-sm">
            India vs Australia — scores and ball-by-ball commentary.
          </p>

        </div>

        <span className="inline-flex items-center gap-2 rounded-full bg-slate-500/10 px-3 py-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">

          {mode === 'offline'
            ? 'OFFLINE SIMULATION'
            : 'SERVER MODE'}

        </span>

      </div>

      {mode === 'live' ? (
        <LiveMatch />
      ) : (
        <OfflineMatch
          onSwitchToLive={() => setMode('live')}
        />
      )}
    </div>
  );
}