import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

import {
  AlertTriangle,
  Loader2,
  Play,
  RefreshCw,
  ShieldCheck,
  Trash2,
  X,
  Activity,
  Wifi,
  WifiOff,
  MessageCircle,
  Search,
  ArrowUpRight,
  Clock,
  Radio,
  CheckCircle2,
  Info,
  Settings,
  Hash,
} from 'lucide-react';

import { useToast } from '../context/ToastContext';
import { chatApi, matchesApi } from '../services/api';
import { useMatchSocket } from '../hooks/useMatchSocket';
import { DEFAULT_MATCH_ID } from '../utils/constants';

import {
  formatTimestamp,
  getMessageId,
} from '../utils/formatters';

import ScoreCard from '../components/ScoreCard';
import RecentDeliveries from '../components/RecentDeliveries';

import {
  ListSkeleton,
  ScoreCardSkeleton,
} from '../components/Skeletons';

import EmptyState from '../components/EmptyState';

const AVATAR_COLORS = [
  'bg-emerald-500/15 text-emerald-500',
  'bg-sky-500/15 text-sky-500',
  'bg-violet-500/15 text-violet-500',
  'bg-amber-500/15 text-amber-500',
  'bg-rose-500/15 text-rose-500',
  'bg-teal-500/15 text-teal-500',
];

function getAuthor(message) {
  return (
    message.username ||
    message.userName ||
    message.user?.name ||
    message.name ||
    'Fan'
  );
}

function getBody(message) {
  return message.message || message.text || '';
}

function getInitials(name) {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word.charAt(0))
      .join('')
      .toUpperCase() || 'F'
  );
}

function getAvatarColor(name) {
  let hash = 0;

  for (let index = 0; index < name.length; index++) {
    hash = (hash * 31 + name.charCodeAt(index)) | 0;
  }

  return AVATAR_COLORS[
    Math.abs(hash) % AVATAR_COLORS.length
  ];
}

function formatNumber(value) {
  if (value === null || value === undefined) {
    return '—';
  }

  return Number(value).toLocaleString('en-IN');
}

function getConnectionDetails(status) {
  switch (status) {
    case 'connected':
      return {
        label: 'Connected',
        icon: Wifi,
        color: 'text-emerald-500',
        background: 'bg-emerald-500/10',
        description: 'Receiving real-time updates',
      };

    case 'connecting':
      return {
        label: 'Connecting',
        icon: Loader2,
        color: 'text-sky-500',
        background: 'bg-sky-500/10',
        description: 'Establishing connection',
      };

    case 'reconnecting':
      return {
        label: 'Reconnecting',
        icon: RefreshCw,
        color: 'text-amber-500',
        background: 'bg-amber-500/10',
        description: 'Restoring live connection',
      };

    default:
      return {
        label: 'Disconnected',
        icon: WifiOff,
        color: 'text-rose-500',
        background: 'bg-rose-500/10',
        description: 'Live connection unavailable',
      };
  }
}

// Reusable dashboard statistics card
function StatCard({
  icon: Icon,
  title,
  value,
  description,
  color,
  background,
  animate = false,
}) {
  return (
    <div className="card min-w-0 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2">

        <div className="min-w-0">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {title}
          </p>

          <p
            className={`mt-2 font-mono text-xl font-extrabold sm:text-2xl ${color}`}
          >
            {value}
          </p>
        </div>

        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${background}`}
        >
          <Icon
            className={`h-5 w-5 ${color} ${
              animate ? 'animate-spin' : ''
            }`}
          />
        </div>
      </div>

      <p className="mt-3 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
        {description}
      </p>
    </div>
  );
}

export default function AdminDashboardPage() {
  const toast = useToast();

  const {
    match,
    balls,
    messages,
    loading,
    chatLoading,
    error,
    chatError,
    connectionStatus,
    lastUpdated,
    refreshAll,
    refreshSnapshot,
    refreshChat,
    reconnect,
    removeLocalChatMessage,
  } = useMatchSocket(DEFAULT_MATCH_ID, {
    includeChat: true,
  });

  const [simulating, setSimulating] =
    useState(false);

  const [refreshing, setRefreshing] =
    useState(false);

  const [confirmTarget, setConfirmTarget] =
    useState(null);

  const [deleting, setDeleting] =
    useState(false);

  const [search, setSearch] = useState('');

  const [sortOrder, setSortOrder] =
    useState('newest');

  const [lastManualDelivery, setLastManualDelivery] =
    useState(null);

  const [sessionDeletedCount, setSessionDeletedCount] =
    useState(0);

  const simulateRef = useRef(false);
  const deleteRef = useRef(false);
  const refreshRef = useRef(false);
  const dialogRef = useRef(null);

  const connection =
    getConnectionDetails(connectionStatus);

  const normalizedSearch =
    search.trim().toLowerCase();

  const filteredMessages = messages.filter(
    (message) => {
      const author = getAuthor(message).toLowerCase();
      const body = getBody(message).toLowerCase();

      return (
        author.includes(normalizedSearch) ||
        body.includes(normalizedSearch)
      );
    }
  );

  const displayedMessages =
    sortOrder === 'newest'
      ? [...filteredMessages].reverse()
      : filteredMessages;

  const latestBall =
    balls.length > 0
      ? balls[balls.length - 1]
      : null;

  // Open and close native confirmation dialog
  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) return;

    if (confirmTarget && !dialog.open) {
      dialog.showModal();
    } else if (!confirmTarget && dialog.open) {
      dialog.close();
    }
  }, [confirmTarget]);

  // Refresh dashboard data
  const handleRefresh = async () => {
    if (refreshRef.current) return;

    refreshRef.current = true;
    setRefreshing(true);

    try {
      await refreshAll();
    } catch (err) {
      toast.error(
        err.message || 'Unable to refresh dashboard.'
      );
    } finally {
      refreshRef.current = false;
      setRefreshing(false);
    }
  };

  // Manually simulate next delivery
  const handleSimulateBall = async () => {
    if (simulateRef.current || !match) return;

    simulateRef.current = true;
    setSimulating(true);

    try {
      const res = await matchesApi.simulateBall(
        DEFAULT_MATCH_ID
      );

      const summary =
        res?.ball?.commentary ||
        res?.message ||
        'Next delivery simulated successfully.';

      setLastManualDelivery({
        commentary: summary,
        seq: res?.ball?.seq,
        timestamp: Date.now(),
      });

      toast.success(summary);

      try {
        await refreshSnapshot({
          resetOnCycleChange: true,
        });
      } catch {
        toast.error(
          'Delivery simulated, but the scoreboard refresh failed.'
        );
      }
    } catch (err) {
      toast.error(
        err.message || 'Failed to simulate delivery.'
      );
    } finally {
      simulateRef.current = false;
      setSimulating(false);
    }
  };

  // Close delete confirmation
  const closeDeleteModal = () => {
    if (deleteRef.current) return;

    setConfirmTarget(null);
  };

  // Confirm chat message deletion
  const handleConfirmDelete = async () => {
    if (!confirmTarget || deleteRef.current) {
      return;
    }

    const targetId = getMessageId(confirmTarget);

    if (!targetId) {
      toast.error('Invalid message ID.');
      setConfirmTarget(null);
      return;
    }

    deleteRef.current = true;
    setDeleting(true);

    try {
      await chatApi.deleteMessage(targetId);

      removeLocalChatMessage(targetId);

      setSessionDeletedCount(
        (previous) => previous + 1
      );

      toast.success('Chat message removed.');

      setConfirmTarget(null);
    } catch (err) {
      toast.error(
        err.message || 'Failed to delete chat message.'
      );
    } finally {
      deleteRef.current = false;
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">

      {/* Admin header */}
      <section className="card relative mb-6 overflow-hidden p-5 sm:p-7">

        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-500 via-teal-400 to-sky-500" />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-emerald-500/10 blur-3xl"
        />

        <div className="relative flex flex-wrap items-center justify-between gap-5">

          <div className="flex items-center gap-4">

            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-emerald-500/20 bg-emerald-500/10 sm:h-16 sm:w-16">

              <ShieldCheck className="h-8 w-8 text-emerald-500" />
            </div>

            <div>
              <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">

                <ShieldCheck className="h-3 w-3" />

                Administrator
              </div>

              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                Admin Control Centre
              </h1>

              <p className="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400 sm:text-sm">
                Match operations and community moderation
              </p>
            </div>
          </div>

          <Link
            to="/"
            className="btn-secondary text-xs sm:text-sm"
          >
            <Radio className="h-4 w-4 text-emerald-500" />

            View Live Match

            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* Dashboard statistics */}
      <div className="mb-6 grid grid-cols-2 gap-3 xl:grid-cols-4">

        <StatCard
          icon={connection.icon}
          title="WebSocket Status"
          value={connection.label}
          description={connection.description}
          color={connection.color}
          background={connection.background}
          animate={
            connectionStatus === 'connecting' ||
            connectionStatus === 'reconnecting'
          }
        />

        <StatCard
          icon={RefreshCw}
          title="Match Cycle"
          value={
            match?.matchCycle != null
              ? `#${formatNumber(match.matchCycle)}`
              : '—'
          }
          description="Current demo match cycle"
          color="text-sky-500"
          background="bg-sky-500/10"
        />

        <StatCard
          icon={Activity}
          title="Delivery Sequence"
          value={formatNumber(match?.lastSeq)}
          description="Latest sequence in match snapshot"
          color="text-violet-500"
          background="bg-violet-500/10"
        />

        <StatCard
          icon={MessageCircle}
          title="Loaded Messages"
          value={
            chatLoading || chatError
              ? '—'
              : formatNumber(messages.length)
          }
          description="Messages available for moderation"
          color="text-amber-500"
          background="bg-amber-500/10"
        />
      </div>

      {/* Match operations */}
      <section className="card mb-6 p-4 sm:p-6">

        <div className="flex flex-wrap items-start justify-between gap-4">

          <div className="flex items-start gap-3">

            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10">

              <Settings className="h-5 w-5 text-emerald-500" />
            </div>

            <div>
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                Match Operations
              </h2>

              <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                Manage the demo match and trigger manual deliveries.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">

            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              className="btn-secondary text-xs sm:text-sm"
            >
              <RefreshCw
                className={`h-4 w-4 ${
                  refreshing ? 'animate-spin' : ''
                }`}
              />

              {refreshing ? 'Refreshing...' : 'Refresh'}
            </button>

            <button
              type="button"
              onClick={handleSimulateBall}
              disabled={simulating || loading || !match}
              className="btn-primary text-xs sm:text-sm"
            >
              {simulating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />

                  Simulating...
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />

                  Simulate Ball
                </>
              )}
            </button>
          </div>
        </div>

        {/* Match information */}
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-navy-900">

            <p className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">

              <Hash className="h-3.5 w-3.5" />

              Match ID
            </p>

            <p className="mt-2 font-mono text-sm font-bold text-slate-900 dark:text-white">
              {match?.matchId || DEFAULT_MATCH_ID}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-navy-900">

            <p className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">

              <Activity className="h-3.5 w-3.5" />

              Match Status
            </p>

            <div className="mt-2 flex items-center gap-2">

              <span
                className={`h-2 w-2 rounded-full ${
                  match?.status === 'live'
                    ? 'bg-emerald-500 motion-safe:animate-pulse'
                    : 'bg-slate-400'
                }`}
              />

              <span className="text-sm font-bold capitalize text-slate-900 dark:text-white">
                {match?.status || 'Unavailable'}
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-navy-900">

            <p className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">

              <Clock className="h-3.5 w-3.5" />

              Last Updated
            </p>

            <p className="mt-2 font-mono text-sm font-bold text-slate-900 dark:text-white">
              {lastUpdated
                ? formatTimestamp(lastUpdated)
                : '—'}
            </p>
          </div>
        </div>

        {/* Automatic simulator information */}
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-sky-500/20 bg-sky-500/5 p-3">

          <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-500" />

          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            The automatic simulator is configured to
            generate deliveries every 3 seconds.
            Simulate Ball requests an additional delivery
            without stopping the automatic simulator.
          </p>
        </div>

        {/* Connection recovery */}
        {connectionStatus !== 'connected' && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-3">

            <div className="flex items-center gap-2 text-xs font-medium text-amber-600 dark:text-amber-400">

              <WifiOff className="h-4 w-4" />

              Live connection is not currently established.
            </div>

            <button
              type="button"
              onClick={() => reconnect()}
              className="btn-secondary text-xs"
            >
              <RefreshCw className="h-3.5 w-3.5" />

              Reconnect
            </button>
          </div>
        )}

        {/* Last manual operation */}
        {lastManualDelivery && (
          <div className="mt-4 flex items-start gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3.5">

            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" />

            <div className="min-w-0 flex-1">

              <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                Last Manual Delivery
              </p>

              <p className="mt-1 text-sm text-slate-700 [overflow-wrap:anywhere] dark:text-slate-200">
                {lastManualDelivery.commentary}
              </p>

              <div className="mt-2 flex flex-wrap gap-3 text-[10px] text-slate-500 dark:text-slate-400">

                {lastManualDelivery.seq != null && (
                  <span>
                    Sequence: {lastManualDelivery.seq}
                  </span>
                )}

                <span>
                  {formatTimestamp(
                    lastManualDelivery.timestamp
                  )}
                </span>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Match loading state */}
      {loading ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">

          <div className="space-y-6 lg:col-span-7">
            <ScoreCardSkeleton />
            <ListSkeleton rows={4} />
          </div>

          <div className="lg:col-span-5">
            <ListSkeleton rows={6} />
          </div>
        </div>
      ) : error && !match ? (
        <EmptyState
          variant="error"
          title="Unable to Load Admin Data"
          description={error}
          actionLabel="Retry"
          onAction={handleRefresh}
        />
      ) : (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">

          {/* Match monitoring */}
          <div className="min-w-0 space-y-5 lg:col-span-7">

            <div className="flex items-center justify-between gap-2">

              <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900 dark:text-white">

                <Radio className="h-5 w-5 text-emerald-500" />

                Live Match Monitor
              </h2>

              <span
                className={`flex items-center gap-1.5 text-xs font-semibold ${connection.color}`}
              >
                <span className="h-2 w-2 rounded-full bg-current" />

                {connection.label}
              </span>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-xs text-amber-600 dark:text-amber-400"
              >
                {error}
              </div>
            )}

            {match && (
              <ScoreCard
                match={match}
                connectionStatus={connectionStatus}
                onRefresh={handleRefresh}
                onReconnect={reconnect}
                lastUpdated={lastUpdated}
              />
            )}

            <RecentDeliveries
              balls={balls}
              limit={18}
            />

            {/* Latest delivery details */}
            {latestBall && (
              <section className="card p-4 sm:p-5">

                <div className="mb-4 flex items-center gap-2">

                  <Activity className="h-5 w-5 text-emerald-500" />

                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    Latest Delivery Details
                  </h3>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">

                  {[
                    {
                      label: 'Sequence',
                      value: latestBall.seq,
                    },
                    {
                      label: 'Innings',
                      value: latestBall.innings,
                    },
                    {
                      label: 'Runs',
                      value: latestBall.runs,
                    },
                    {
                      label: 'Legal Delivery',
                      value:
                        latestBall.isLegal === true
                          ? 'Yes'
                          : latestBall.isLegal === false
                            ? 'No'
                            : '—',
                    },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-xl bg-slate-50 p-3 dark:bg-navy-900"
                    >
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">
                        {item.label}
                      </p>

                      <p className="mt-1.5 font-mono text-sm font-bold text-slate-900 dark:text-white">
                        {item.value ?? '—'}
                      </p>
                    </div>
                  ))}
                </div>

                <p className="mt-4 rounded-xl border border-emerald-500/15 bg-emerald-500/5 p-3 text-sm leading-relaxed text-slate-700 [overflow-wrap:anywhere] dark:text-slate-300">
                  {latestBall.commentary ||
                    'No commentary available.'}
                </p>
              </section>
            )}
          </div>

          {/* Chat moderation */}
          <section className="card relative flex h-[720px] min-w-0 flex-col overflow-hidden lg:col-span-5">

            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-400" />

            {/* Moderation header */}
            <div className="border-b border-slate-200 p-4 dark:border-slate-800 sm:p-5">

              <div className="flex items-start justify-between gap-3">

                <div className="flex items-center gap-3">

                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10">

                    <ShieldCheck className="h-6 w-6 text-emerald-500" />
                  </div>

                  <div>
                    <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                      Chat Moderation
                    </h2>

                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Manage fan conversations
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => refreshChat()}
                  disabled={chatLoading}
                  aria-label="Refresh chat messages"
                  className="btn-secondary !px-2.5 !py-2"
                >
                  <RefreshCw
                    className={`h-4 w-4 ${
                      chatLoading ? 'animate-spin' : ''
                    }`}
                  />
                </button>
              </div>

              {/* Moderation statistics */}
              <div className="mt-4 grid grid-cols-2 gap-3">

                <div className="rounded-xl border border-sky-500/15 bg-sky-500/5 p-3">

                  <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                    Loaded Messages
                  </p>

                  <p className="mt-1 font-mono text-xl font-extrabold text-sky-500">
                    {chatLoading || chatError
                      ? '—'
                      : messages.length}
                  </p>
                </div>

                <div className="rounded-xl border border-rose-500/15 bg-rose-500/5 p-3">

                  <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                    Removed This Session
                  </p>

                  <p className="mt-1 font-mono text-xl font-extrabold text-rose-500">
                    {sessionDeletedCount}
                  </p>
                </div>
              </div>

              {/* Search input */}
              <div className="relative mt-4">

                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                <input
                  type="search"
                  value={search}
                  onChange={(event) =>
                    setSearch(event.target.value)
                  }
                  placeholder="Search fans or messages..."
                  aria-label="Search chat messages"
                  className="input-field !py-2.5 !pl-10 text-xs"
                />
              </div>

              {/* Sort messages */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">

                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  {chatLoading || chatError
                    ? 'Messages unavailable'
                    : `${displayedMessages.length} of ${messages.length} messages`}
                </span>

                <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-navy-900">

                  {[
                    {
                      value: 'newest',
                      label: 'Newest',
                    },
                    {
                      value: 'oldest',
                      label: 'Oldest',
                    },
                  ].map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={
                        sortOrder === option.value
                      }
                      onClick={() =>
                        setSortOrder(option.value)
                      }
                      className={`rounded-md px-2.5 py-1.5 text-[10px] font-bold transition-colors ${
                        sortOrder === option.value
                          ? 'bg-emerald-600 text-white'
                          : 'text-slate-500 hover:text-emerald-500 dark:text-slate-400'
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Chat messages */}
            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain p-4">

              {chatLoading ? (
                <ListSkeleton rows={5} />
              ) : chatError ? (
                <EmptyState
                  variant="error"
                  title="Chat Unavailable"
                  description={chatError}
                  actionLabel="Retry"
                  onAction={refreshChat}
                />
              ) : messages.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center p-5 text-center">

                  <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/10">

                    <MessageCircle className="h-7 w-7 text-emerald-500" />
                  </div>

                  <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                    No Messages to Moderate
                  </p>

                  <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    Fan messages will appear here as
                    conversations take place.
                  </p>
                </div>
              ) : displayedMessages.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center p-5 text-center">

                  <Search className="mb-3 h-8 w-8 text-slate-400" />

                  <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                    No Matching Messages
                  </p>

                  <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                    Try another fan name or keyword.
                  </p>

                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    className="mt-4 text-xs font-bold text-emerald-500 hover:underline"
                  >
                    Clear Search
                  </button>
                </div>
              ) : (
                displayedMessages.map((message, index) => {
                  const id = getMessageId(message);
                  const author = getAuthor(message);
                  const body = getBody(message);

                  const time = formatTimestamp(
                    message.createdAt ||
                      message.timestamp
                  );

                  return (
                    <div
                      key={id || index}
                      className="group rounded-xl border border-slate-200 bg-slate-50 p-3 transition-colors hover:border-emerald-500/20 dark:border-slate-800 dark:bg-navy-900"
                    >
                      <div className="flex items-start gap-3">

                        {/* Fan avatar */}
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold ${getAvatarColor(author)}`}
                        >
                          {getInitials(author)}
                        </div>

                        {/* Message content */}
                        <div className="min-w-0 flex-1">

                          <div className="flex flex-wrap items-center gap-2">

                            <span className="text-xs font-bold text-slate-900 [overflow-wrap:anywhere] dark:text-white">
                              {author}
                            </span>

                            {time && (
                              <span className="font-mono text-[10px] text-slate-400">
                                {time}
                              </span>
                            )}
                          </div>

                          <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-slate-700 [overflow-wrap:anywhere] dark:text-slate-200">
                            {body}
                          </p>
                        </div>

                        {/* Delete message */}
                        {id && (
                          <button
                            type="button"
                            disabled={deleting}
                            onClick={() =>
                              setConfirmTarget(message)
                            }
                            aria-label={`Delete message from ${author}`}
                            title="Remove message"
                            className="shrink-0 rounded-lg border border-rose-500/20 bg-rose-500/10 p-2 text-rose-500 transition-colors hover:bg-rose-500 hover:text-white disabled:opacity-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Moderation footer */}
            <div className="flex items-start gap-2 border-t border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-navy-900">

              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />

              <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                Moderation actions are processed by the
                backend and broadcast to connected fans.
              </p>
            </div>
          </section>
        </div>
      )}

      {/* Delete confirmation dialog */}
      <dialog
        ref={dialogRef}
        aria-labelledby="delete-modal-title"
        onCancel={(event) => {
          event.preventDefault();
          closeDeleteModal();
        }}
        className="card fixed inset-0 m-auto max-h-[90vh] w-[calc(100%-2rem)] max-w-md overflow-y-auto p-5 shadow-2xl backdrop:bg-slate-950/75 backdrop:backdrop-blur-sm sm:p-6"
      >
        {confirmTarget && (
          <>
            <div className="flex items-start justify-between gap-3">

              <div className="flex items-center gap-3">

                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-rose-500/10">

                  <AlertTriangle className="h-6 w-6 text-rose-500" />
                </div>

                <div>
                  <h3
                    id="delete-modal-title"
                    className="text-lg font-extrabold text-slate-900 dark:text-white"
                  >
                    Remove Message?
                  </h3>

                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Administrator moderation action
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={deleting}
                onClick={closeDeleteModal}
                aria-label="Close confirmation"
                className="rounded-lg p-1 text-slate-400 hover:text-slate-600 disabled:opacity-50 dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              This message will be removed from the
              public fan chat. Connected users will
              receive the moderation update.
            </p>

            {/* Message preview */}
            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-navy-900">

              <div className="flex items-center gap-2">

                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${getAvatarColor(
                    getAuthor(confirmTarget)
                  )}`}
                >
                  {getInitials(
                    getAuthor(confirmTarget)
                  )}
                </div>

                <p className="text-xs font-bold text-slate-800 [overflow-wrap:anywhere] dark:text-slate-200">
                  {getAuthor(confirmTarget)}
                </p>
              </div>

              <p className="mt-3 max-h-40 overflow-y-auto whitespace-pre-wrap text-sm leading-relaxed text-slate-700 [overflow-wrap:anywhere] dark:text-slate-300">
                {getBody(confirmTarget)}
              </p>
            </div>

            {/* Confirmation actions */}
            <div className="mt-6 flex justify-end gap-2">

              <button
                type="button"
                autoFocus
                disabled={deleting}
                onClick={closeDeleteModal}
                className="btn-secondary text-sm"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="btn-danger text-sm"
              >
                {deleting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />

                    Removing...
                  </>
                ) : (
                  <>
                    <Trash2 className="h-4 w-4" />

                    Confirm Delete
                  </>
                )}
              </button>
            </div>
          </>
        )}
      </dialog>

      {/* Admin footer */}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-center text-[11px] text-slate-500 dark:text-slate-400">

        <ShieldCheck className="h-4 w-4 text-emerald-500" />

        Krikkbuzz Live Administration · Authorized access only
      </div>
    </div>
  );
}