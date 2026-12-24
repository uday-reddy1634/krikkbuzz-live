import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import { Link } from 'react-router-dom';

import {
  Award,
  Medal,
  RefreshCw,
  Trophy,
  Crown,
  Users,
  Target,
  TrendingUp,
  Search,
  UserRound,
  ArrowRight,
  Activity,
  BarChart3,
  AlertCircle,
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import { predictionsApi } from '../services/api';
import { TableSkeleton } from '../components/Skeletons';
import EmptyState from '../components/EmptyState';

const RANK_STYLES = {
  1: {
    icon: Crown,
    color: 'text-amber-600 dark:text-amber-400',
    background: 'bg-amber-500/15',
    border: 'border-amber-500/40',
    podium: 'bg-gradient-to-b from-amber-500/30 to-amber-500/5',
    height: 'h-28 sm:h-36',
    avatar: 'h-16 w-16 sm:h-20 sm:w-20',
    row: 'bg-amber-500/5',
  },

  2: {
    icon: Medal,
    color: 'text-slate-600 dark:text-slate-300',
    background: 'bg-slate-400/15',
    border: 'border-slate-400/40',
    podium: 'bg-gradient-to-b from-slate-400/30 to-slate-400/5',
    height: 'h-20 sm:h-28',
    avatar: 'h-12 w-12 sm:h-16 sm:w-16',
    row: 'bg-slate-100/60 dark:bg-slate-800/30',
  },

  3: {
    icon: Award,
    color: 'text-orange-600 dark:text-orange-400',
    background: 'bg-orange-500/15',
    border: 'border-orange-500/40',
    podium: 'bg-gradient-to-b from-orange-500/30 to-orange-500/5',
    height: 'h-16 sm:h-24',
    avatar: 'h-12 w-12 sm:h-16 sm:w-16',
    row: 'bg-orange-500/5',
  },
};

const AVATAR_COLORS = [
  'bg-blue-600 text-white',
  'bg-violet-600 text-white',
  'bg-teal-600 text-white',
  'bg-pink-600 text-white',
  'bg-indigo-600 text-white',
  'bg-orange-600 text-white',
  'bg-cyan-600 text-white',
];

function normalizeLeaderboard(payload) {
  if (Array.isArray(payload)) return payload;

  if (payload && typeof payload === 'object') {
    if (Array.isArray(payload.leaderboard)) {
      return payload.leaderboard;
    }

    if (Array.isArray(payload.data)) {
      return payload.data;
    }
  }

  return [];
}

const normalizeId = (value) => {
  if (!value) return '';

  if (typeof value === 'object') {
    return String(value._id || value.id || '');
  }

  return String(value);
};

const getFanName = (row) => {
  return (
    row.name ||
    row.fanName ||
    row.username ||
    'Anonymous Fan'
  );
};

const getPoints = (row) => {
  return Number(
    row.totalPoints ?? row.points ?? 0
  ) || 0;
};

const getTotalPredictions = (row) => {
  return Number(
    row.totalPredictions ?? row.predictions ?? 0
  ) || 0;
};

const getCorrectPredictions = (row) => {
  return Number(
    row.correctPredictions ?? row.correct ?? 0
  ) || 0;
};

const getAccuracy = (row) => {
  const total = getTotalPredictions(row);
  const correct = getCorrectPredictions(row);

  return total > 0
    ? Math.round((correct / total) * 100)
    : null;
};

const getInitials = (name) => {
  return (
    String(name || 'Fan')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word.charAt(0))
      .join('')
      .toUpperCase() || 'F'
  );
};

const getAvatarColor = (name) => {
  let hash = 0;

  const value = String(name || 'Fan');

  for (let i = 0; i < value.length; i++) {
    hash =
      (hash * 31 + value.charCodeAt(i)) >>> 0;
  }

  return AVATAR_COLORS[
    hash % AVATAR_COLORS.length
  ];
};

// Reusable statistics card
function StatCard({
  label,
  value,
  icon: Icon,
  color,
  background,
  description,
}) {
  return (
    <div className="card min-w-0 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          {label}
        </p>

        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${background}`}
        >
          <Icon className={`h-4 w-4 ${color}`} />
        </div>
      </div>

      <p
        className={`mt-3 font-mono text-2xl font-extrabold sm:text-3xl ${color}`}
      >
        {value}
      </p>

      <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
        {description}
      </p>
    </div>
  );
}

// Top-three podium component
function PodiumCard({
  row,
  rank,
  isSelf,
}) {
  const styles = RANK_STYLES[rank];
  const Icon = styles.icon;

  if (!row) {
    return (
      <div className="flex min-w-0 flex-1 flex-col items-center gap-3">
        <Icon
          className={`h-6 w-6 opacity-30 ${styles.color}`}
        />

        <div
          className={`flex items-center justify-center rounded-full border-2 border-dashed ${styles.avatar} ${styles.border}`}
        >
          <UserRound className="h-6 w-6 text-slate-400" />
        </div>

        <p className="text-xs font-semibold text-slate-400">
          Unclaimed
        </p>

        <p className="font-mono text-xs text-slate-400">
          — pts
        </p>

        <div
          className={`flex w-full items-center justify-center rounded-t-xl border border-b-0 opacity-40 ${styles.border} ${styles.podium} ${styles.height}`}
        >
          <span
            className={`font-mono text-3xl font-extrabold ${styles.color}`}
          >
            {rank}
          </span>
        </div>
      </div>
    );
  }

  const name = getFanName(row);
  const points = getPoints(row);

  return (
    <div className="flex min-w-0 flex-1 flex-col items-center gap-2 text-center sm:gap-3">

      {/* Rank icon */}
      <Icon
        className={`${
          rank === 1
            ? 'h-8 w-8 sm:h-10 sm:w-10'
            : 'h-6 w-6 sm:h-8 sm:w-8'
        } ${styles.color}`}
      />

      {/* Fan avatar */}
      <div
        className={`relative flex shrink-0 items-center justify-center rounded-full border-2 font-mono text-lg font-extrabold shadow-lg sm:text-2xl ${styles.avatar} ${styles.background} ${styles.border} ${styles.color}`}
      >
        {getInitials(name)}

        <span
          className={`absolute -bottom-2 flex h-6 w-6 items-center justify-center rounded-full border bg-white font-mono text-xs font-extrabold dark:bg-navy-950 ${styles.border} ${styles.color}`}
        >
          {rank}
        </span>
      </div>

      {/* Fan name */}
      <div className="mt-2 w-full min-w-0">
        <p
          title={name}
          className="truncate text-xs font-extrabold text-slate-900 dark:text-white sm:text-base"
        >
          {name}
        </p>

        {isSelf && (
          <span className="mt-1 inline-flex rounded-full bg-emerald-500/15 px-2 py-0.5 text-[9px] font-bold uppercase text-emerald-600 dark:text-emerald-400">
            You
          </span>
        )}
      </div>

      {/* Points */}
      <p
        className={`font-mono text-base font-extrabold sm:text-xl ${styles.color}`}
      >
        {points}

        <span className="ml-1 text-[10px] font-semibold">
          pts
        </span>
      </p>

      <p className="text-[10px] text-slate-500 dark:text-slate-400">
        {getCorrectPredictions(row)} correct
      </p>

      {/* Podium block */}
      <div
        className={`flex w-full flex-col items-center justify-center rounded-t-2xl border border-b-0 ${styles.border} ${styles.podium} ${styles.height}`}
      >
        <span
          className={`font-mono text-3xl font-extrabold sm:text-5xl ${styles.color}`}
        >
          {rank}
        </span>

        <span
          className={`mt-1 text-[9px] font-bold uppercase tracking-wider sm:text-xs ${styles.color}`}
        >
          {rank === 1
            ? 'Champion'
            : rank === 2
              ? 'Silver'
              : 'Bronze'}
        </span>
      </div>
    </div>
  );
}

export default function LeaderboardPage() {
  const { user } = useAuth();

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);

  const requestId = useRef(0);
  const pollingRef = useRef(false);

  // Load leaderboard
  const loadLeaderboard = useCallback(
    async (silent = false) => {
      const id = ++requestId.current;

      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const res =
          await predictionsApi.leaderboard();

        if (id !== requestId.current) return;

        const data = normalizeLeaderboard(res);

        // Preserve the server-provided ranking
        const normalized = data.map(
          (row, index) => ({
            ...row,
            rank:
              Number(row.rank) > 0
                ? Number(row.rank)
                : index + 1,
          })
        );

        setRows(normalized);
        setError(null);
        setLastUpdated(new Date());
      } catch (err) {
        if (id !== requestId.current) return;

        setError(
          err.message ||
            'Failed to load leaderboard.'
        );
      } finally {
        if (id === requestId.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    []
  );

  // Initial loading and automatic refresh
  useEffect(() => {
    loadLeaderboard();

    const timer = setInterval(async () => {
      if (pollingRef.current) return;

      pollingRef.current = true;

      try {
        await loadLeaderboard(true);
      } finally {
        pollingRef.current = false;
      }
    }, 10000);

    return () => {
      clearInterval(timer);
      requestId.current++;
    };
  }, [loadLeaderboard]);

  // Identify the logged-in fan accurately
  const isCurrentUser = (row) => {
    if (!user) return false;

    const rowId = normalizeId(
      row.userId || row._id || row.id
    );

    const userId = normalizeId(
      user.id || user._id || user.userId
    );

    if (rowId && userId) {
      return rowId === userId;
    }

    // Email fallback only when IDs are unavailable
    const rowEmail = row.email || row.userEmail;

    if (rowEmail && user.email) {
      return (
        String(rowEmail).toLowerCase() ===
        String(user.email).toLowerCase()
      );
    }

    return false;
  };

  // Overall statistics
  const totalFans = rows.length;

  const totalPoints = rows.reduce(
    (sum, row) => sum + getPoints(row),
    0
  );

  const totalPredictions = rows.reduce(
    (sum, row) =>
      sum + getTotalPredictions(row),
    0
  );

  const highestPoints = rows.reduce(
    (highest, row) =>
      Math.max(highest, getPoints(row)),
    0
  );

  // Top three fans
  const firstPlace = rows.find(
    (row) => row.rank === 1
  );

  const secondPlace = rows.find(
    (row) => row.rank === 2
  );

  const thirdPlace = rows.find(
    (row) => row.rank === 3
  );

  // Personal ranking
  const currentUserRow =
    rows.find(isCurrentUser);

  // Search without changing original ranks
  const filteredRows = rows.filter((row) =>
    getFanName(row)
      .toLowerCase()
      .includes(search.trim().toLowerCase())
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">

      {/* Page header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-500/10 sm:h-14 sm:w-14">
            <Trophy className="h-6 w-6 text-amber-500" />
          </div>

          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              Prediction Leaderboard
            </h1>

            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
              Predict. Compete. Become the champion.
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={loading || refreshing}
          onClick={() => loadLeaderboard(true)}
          className="btn-secondary !py-2 text-xs"
        >
          <RefreshCw
            className={`h-4 w-4 ${
              loading || refreshing
                ? 'animate-spin'
                : ''
            }`}
          />

          Refresh
        </button>
      </div>

      {/* Loading state */}
      {loading ? (
        <TableSkeleton rows={6} cols={6} />
      ) : error && rows.length === 0 ? (
        /* Error state */
        <EmptyState
          variant="error"
          title="Unable to Load Leaderboard"
          description={error}
          actionLabel="Retry"
          onAction={() => loadLeaderboard()}
        />
      ) : rows.length === 0 ? (
        /* Empty state */
        <EmptyState
          icon={Trophy}
          title="Leaderboard Is Empty"
          description="Once fans submit predictions and overs complete, rankings will appear here."
          actionLabel="Make a Prediction"
          actionTo="/predictions"
        />
      ) : (
        <>
          {/* Refresh error warning */}
          {error && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300"
            >
              <AlertCircle className="h-4 w-4 shrink-0" />

              <span>
                Unable to refresh rankings.
                Showing the last successfully loaded
                leaderboard.
              </span>
            </div>
          )}

          {/* Overall statistics */}
          <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard
              label="Ranked Fans"
              value={totalFans}
              icon={Users}
              color="text-sky-600 dark:text-sky-400"
              background="bg-sky-500/10"
              description="Fans on the leaderboard"
            />

            <StatCard
              label="Total Points"
              value={totalPoints.toLocaleString()}
              icon={Trophy}
              color="text-amber-600 dark:text-amber-400"
              background="bg-amber-500/10"
              description="Community points"
            />

            <StatCard
              label="Evaluated"
              value={totalPredictions.toLocaleString()}
              icon={Target}
              color="text-emerald-600 dark:text-emerald-400"
              background="bg-emerald-500/10"
              description="Evaluated predictions"
            />

            <StatCard
              label="Highest Score"
              value={highestPoints}
              icon={TrendingUp}
              color="text-violet-600 dark:text-violet-400"
              background="bg-violet-500/10"
              description="Top fan points"
            />
          </div>

          {/* Top-three podium */}
          <section
            aria-label="Top three ranked fans"
            className="card relative mb-6 overflow-hidden p-4 pb-0 sm:p-6 sm:pb-0"
          >
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-slate-400 via-amber-400 to-orange-500" />

            <div className="mb-6 flex items-center justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900 dark:text-white">
                  <Crown className="h-5 w-5 text-amber-500" />

                  Top Performers
                </h2>

                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Meet the top three prediction fans
                </p>
              </div>
            </div>

            <div className="mx-auto flex max-w-2xl items-end gap-2 sm:gap-5">

              <PodiumCard
                row={secondPlace}
                rank={2}
                isSelf={
                  secondPlace
                    ? isCurrentUser(secondPlace)
                    : false
                }
              />

              <PodiumCard
                row={firstPlace}
                rank={1}
                isSelf={
                  firstPlace
                    ? isCurrentUser(firstPlace)
                    : false
                }
              />

              <PodiumCard
                row={thirdPlace}
                rank={3}
                isSelf={
                  thirdPlace
                    ? isCurrentUser(thirdPlace)
                    : false
                }
              />
            </div>
          </section>

          {/* Personal ranking */}
          {user && (
            <section className="card mb-6 overflow-hidden border-emerald-500/25 p-4 sm:p-5">

              <div className="mb-4 flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10">
                  <UserRound className="h-5 w-5 text-emerald-500" />
                </div>

                <div>
                  <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                    Your Ranking
                  </h2>

                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Track your leaderboard performance
                  </p>
                </div>
              </div>

              {currentUserRow ? (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">

                  <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3 text-center">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Rank
                    </p>

                    <p className="mt-2 font-mono text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
                      #{currentUserRow.rank}
                    </p>
                  </div>

                  <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-center">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Points
                    </p>

                    <p className="mt-2 font-mono text-2xl font-extrabold text-amber-600 dark:text-amber-400">
                      {getPoints(currentUserRow)}
                    </p>
                  </div>

                  <div className="rounded-xl border border-sky-500/20 bg-sky-500/5 p-3 text-center">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Correct
                    </p>

                    <p className="mt-2 font-mono text-2xl font-extrabold text-sky-600 dark:text-sky-400">
                      {getCorrectPredictions(currentUserRow)}
                    </p>
                  </div>

                  <div className="rounded-xl border border-violet-500/20 bg-violet-500/5 p-3 text-center">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Accuracy
                    </p>

                    <p className="mt-2 font-mono text-2xl font-extrabold text-violet-600 dark:text-violet-400">
                      {getAccuracy(currentUserRow) !== null
                        ? `${getAccuracy(currentUserRow)}%`
                        : '—'}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-slate-300 p-4 dark:border-slate-700">

                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      Not ranked yet
                    </p>

                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Complete predictions to appear on the leaderboard.
                    </p>
                  </div>

                  <Link
                    to="/predictions"
                    className="btn-primary text-xs"
                  >
                    Make a Prediction

                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              )}
            </section>
          )}

          {/* All rankings */}
          <section className="card overflow-hidden">

            {/* Table header */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 p-4 dark:border-slate-800 sm:p-5">

              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/10">
                  <BarChart3 className="h-5 w-5 text-emerald-500" />
                </div>

                <div>
                  <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                    All Rankings
                  </h2>

                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Ranked by prediction points
                  </p>
                </div>
              </div>

              {/* Fan search */}
              <div className="flex w-full items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 focus-within:border-emerald-500/50 dark:border-slate-700 dark:bg-navy-900 sm:w-64">

                <Search className="h-4 w-4 shrink-0 text-slate-400" />

                <input
                  type="search"
                  value={search}
                  onChange={(event) =>
                    setSearch(event.target.value)
                  }
                  placeholder="Search fan name..."
                  aria-label="Search leaderboard fans"
                  className="w-full min-w-0 bg-transparent text-xs text-slate-900 outline-none placeholder:text-slate-400 dark:text-white"
                />
              </div>
            </div>

            {/* Search empty state */}
            {filteredRows.length === 0 ? (
              <div className="px-4 py-12 text-center">
                <Search className="mx-auto mb-3 h-8 w-8 text-slate-400" />

                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  No matching fans
                </h3>

                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Try searching for another fan name.
                </p>

                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="mt-3 text-xs font-bold text-emerald-600 hover:underline dark:text-emerald-400"
                >
                  Clear Search
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full whitespace-nowrap text-left text-sm">

                  <thead className="border-b border-slate-200 bg-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-navy-900 dark:text-slate-400">

                    <tr>
                      <th className="px-4 py-4">
                        Rank
                      </th>

                      <th className="px-4 py-4">
                        Fan Name
                      </th>

                      <th className="px-4 py-4 text-right">
                        Points
                      </th>

                      <th className="px-4 py-4 text-right">
                        Evaluated
                      </th>

                      <th className="px-4 py-4 text-right">
                        Correct
                      </th>

                      <th className="px-4 py-4 text-right">
                        Accuracy
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">

                    {filteredRows.map((row, index) => {
                      const rank = row.rank;

                      const styles = RANK_STYLES[rank];

                      const RankIcon = styles?.icon;

                      const name = getFanName(row);

                      const points = getPoints(row);

                      const total =
                        getTotalPredictions(row);

                      const correct =
                        getCorrectPredictions(row);

                      const accuracy =
                        getAccuracy(row);

                      const highlight =
                        isCurrentUser(row);

                      return (
                        <tr
                          key={
                            row.userId ||
                            row._id ||
                            row.id ||
                            index
                          }
                          className={`transition-colors ${
                            highlight
                              ? 'bg-emerald-500/10 ring-1 ring-inset ring-emerald-500/30'
                              : styles?.row ||
                                'hover:bg-slate-50 dark:hover:bg-navy-900/50'
                          }`}
                        >

                          {/* Rank */}
                          <td className="px-4 py-4">
                            <div className="flex items-center gap-2">

                              {styles ? (
                                <span
                                  className={`flex h-8 w-8 items-center justify-center rounded-lg border ${styles.background} ${styles.border} ${styles.color}`}
                                >
                                  <RankIcon className="h-4 w-4" />
                                </span>
                              ) : (
                                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 dark:bg-navy-900">
                                  <span className="font-mono text-xs font-bold text-slate-500 dark:text-slate-400">
                                    {rank}
                                  </span>
                                </span>
                              )}

                              {styles && (
                                <span
                                  className={`font-mono text-xs font-bold ${styles.color}`}
                                >
                                  #{rank}
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Fan name and avatar */}
                          <td className="px-4 py-4">
                            <div className="flex items-center gap-3">

                              <div
                                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                                  highlight
                                    ? 'bg-emerald-600 text-white'
                                    : getAvatarColor(name)
                                }`}
                              >
                                {getInitials(name)}
                              </div>

                              <div className="flex items-center gap-2">
                                <span className="font-bold text-slate-900 dark:text-white">
                                  {name}
                                </span>

                                {highlight && (
                                  <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-600 dark:text-emerald-400">
                                    You
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>

                          {/* Points */}
                          <td className="px-4 py-4 text-right">
                            <span className="font-mono text-lg font-extrabold text-emerald-600 dark:text-emerald-400">
                              {points}
                            </span>
                          </td>

                          {/* Evaluated predictions */}
                          <td className="px-4 py-4 text-right font-mono text-slate-700 dark:text-slate-300">
                            {total}
                          </td>

                          {/* Correct predictions */}
                          <td className="px-4 py-4 text-right font-mono font-bold text-slate-900 dark:text-white">
                            {correct}
                          </td>

                          {/* Accuracy */}
                          <td className="px-4 py-4">
                            <div className="flex min-w-[90px] flex-col items-end gap-1.5">

                              <span
                                className={`font-mono text-xs font-bold ${
                                  accuracy === null
                                    ? 'text-slate-400'
                                    : accuracy >= 70
                                      ? 'text-emerald-600 dark:text-emerald-400'
                                      : accuracy >= 40
                                        ? 'text-amber-600 dark:text-amber-400'
                                        : 'text-rose-600 dark:text-rose-400'
                                }`}
                              >
                                {accuracy !== null
                                  ? `${accuracy}%`
                                  : '—'}
                              </span>

                              <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-200 dark:bg-navy-800">
                                <div
                                  className={`h-full rounded-full transition-all duration-500 ${
                                    accuracy >= 70
                                      ? 'bg-emerald-500'
                                      : accuracy >= 40
                                        ? 'bg-amber-500'
                                        : 'bg-rose-500'
                                  }`}
                                  style={{
                                    width: `${Math.max(
                                      0,
                                      Math.min(
                                        100,
                                        accuracy ?? 0
                                      )
                                    )}%`,
                                  }}
                                />
                              </div>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* Table footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-4 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400 sm:px-5">

              <span>
                Showing {filteredRows.length} of {rows.length} fans
              </span>

              <span className="flex items-center gap-1.5">
                <RefreshCw
                  className={`h-3 w-3 ${
                    refreshing
                      ? 'animate-spin'
                      : ''
                  }`}
                />

                Auto refresh every 10s
              </span>
            </div>
          </section>

          {/* Last updated */}
          {lastUpdated && (
            <div className="mt-4 flex items-center justify-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
              <Activity className="h-3.5 w-3.5 text-emerald-500" />

              Last updated:{' '}

              {lastUpdated.toLocaleTimeString()}
            </div>
          )}

          {/* Prediction challenge */}
          <section className="card mt-6 flex flex-wrap items-center justify-between gap-4 p-5">

            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-500/10">
                <Trophy className="h-6 w-6 text-amber-500" />
              </div>

              <div>
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Ready to Climb the Leaderboard?
                </h3>

                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Make your next prediction and earn more points.
                </p>
              </div>
            </div>

            <Link
              to="/predictions"
              className="btn-primary text-xs"
            >
              Make a Prediction

              <ArrowRight className="h-4 w-4" />
            </Link>
          </section>
        </>
      )}
    </div>
  );
}