import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import { Link } from 'react-router-dom';

import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Lock,
  Loader2,
  RefreshCw,
  Target,
  XCircle,
  Ban,
  Trophy,
  TrendingUp,
  Activity,
  Shield,
  Zap,
  History,
  ArrowRight,
  BarChart3,
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

import {
  matchesApi,
  predictionsApi,
} from '../services/api';

import {
  DEFAULT_MATCH_ID,
  PREDICTION_OPTIONS,
} from '../utils/constants';

import { formatDateTime } from '../utils/formatters';

import { TableSkeleton } from '../components/Skeletons';
import EmptyState from '../components/EmptyState';

const STATUS_BADGE = {
  pending: {
    label: 'Pending',
    icon: Clock,
    cls: 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300',
  },

  locked: {
    label: 'Locked',
    icon: Lock,
    cls: 'border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300',
  },

  correct: {
    label: 'Correct',
    icon: CheckCircle2,
    cls: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  },

  incorrect: {
    label: 'Incorrect',
    icon: XCircle,
    cls: 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300',
  },

  cancelled: {
    label: 'Cancelled',
    icon: Ban,
    cls: 'border-slate-400/30 bg-slate-500/10 text-slate-600 dark:text-slate-400',
  },
};

const OPTION_STYLES = {
  '0-5': {
    icon: Shield,
    color: 'text-sky-600 dark:text-sky-400',
    background: 'bg-sky-500/10',
    title: 'Low Scoring',
  },

  '6-10': {
    icon: Target,
    color: 'text-emerald-600 dark:text-emerald-400',
    background: 'bg-emerald-500/10',
    title: 'Balanced',
  },

  '11+': {
    icon: Zap,
    color: 'text-violet-600 dark:text-violet-400',
    background: 'bg-violet-500/10',
    title: 'High Scoring',
  },
};

const HISTORY_FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'correct', label: 'Correct' },
  { value: 'incorrect', label: 'Incorrect' },
  { value: 'pending', label: 'Pending' },
  { value: 'locked', label: 'Locked' },
  { value: 'cancelled', label: 'Cancelled' },
];

function normalizePredictions(payload) {
  if (Array.isArray(payload)) return payload;

  if (payload && typeof payload === 'object') {
    if (Array.isArray(payload.predictions)) {
      return payload.predictions;
    }

    if (Array.isArray(payload.data)) {
      return payload.data;
    }
  }

  return [];
}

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
        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          {label}
        </span>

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

export default function PredictionsPage() {
  const { isAuthenticated, isFan } = useAuth();

  const toast = useToast();

  const [match, setMatch] = useState(null);
  const [history, setHistory] = useState([]);
  const [selected, setSelected] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [submitError, setSubmitError] = useState(null);
  const [submitSuccess, setSubmitSuccess] = useState(null);
  const [historyError, setHistoryError] = useState(null);
  const [matchError, setMatchError] = useState(null);

  const [selectedTarget, setSelectedTarget] = useState('');

  const [historyFilter, setHistoryFilter] = useState('all');

  const requestId = useRef(0);
  const pollingRef = useRef(false);
  const submittingRef = useRef(false);

  // Load match information and prediction history
  const loadData = useCallback(async (silent = false) => {
    const id = ++requestId.current;

    if (silent !== true) {
      setLoading(true);
    }

    const [matchResult, historyResult] =
      await Promise.allSettled([
        matchesApi.get(DEFAULT_MATCH_ID),

        isAuthenticated
          ? predictionsApi.my()
          : Promise.resolve([]),
      ]);

    if (id !== requestId.current) return;

    if (matchResult.status === 'fulfilled') {
      const data = matchResult.value;

      setMatch(data?.match || data?.data || data);
      setMatchError(null);
    } else {
      setMatch(null);

      setMatchError(
        matchResult.reason?.message ||
          'Unable to load match.'
      );
    }

    if (historyResult.status === 'fulfilled') {
      setHistory(
        normalizePredictions(historyResult.value)
      );

      setHistoryError(null);
    } else {
      setHistoryError(
        historyResult.reason?.message ||
          'Failed to load prediction history.'
      );
    }

    setLoading(false);
  }, [isAuthenticated]);

  // Automatically refresh every 3 seconds
  useEffect(() => {
    loadData();

    const timer = setInterval(async () => {
      if (pollingRef.current) return;

      pollingRef.current = true;

      try {
        await loadData(true);
      } finally {
        pollingRef.current = false;
      }
    }, 3000);

    return () => {
      clearInterval(timer);
      requestId.current++;
    };
  }, [loadData]);

  // Calculate the correct upcoming over
  const currentBalls = match?.balls;
  const totalOvers = match?.totalOvers;

  const upcomingOverIndex =
    Math.floor(currentBalls / 6) + 1;

  const upcomingOver = upcomingOverIndex + 1;

  const upcomingOverUnavailable =
    !match ||
    !!matchError ||
    match.status !== 'live' ||
    !Number.isSafeInteger(currentBalls) ||
    currentBalls < 0 ||
    !Number.isSafeInteger(totalOvers) ||
    totalOvers < 1 ||
    !Number.isSafeInteger(match.matchCycle) ||
    match.matchCycle < 1 ||
    ![1, 2].includes(match.innings) ||
    upcomingOverIndex >= totalOvers;

  // Identify the exact prediction target
  const targetKey = upcomingOverUnavailable
    ? ''
    : `${match.matchCycle}:${match.innings}:${upcomingOverIndex}`;

  // Prevent duplicate predictions
  const existingPrediction =
    !upcomingOverUnavailable
      ? history.find((item) =>
          item.matchId === DEFAULT_MATCH_ID &&
          item.matchCycle === match.matchCycle &&
          item.innings === match.innings &&
          item.over === upcomingOverIndex
        )
      : null;

  const alreadyPredicted = Boolean(existingPrediction);

  const predictionDisabled =
    upcomingOverUnavailable ||
    alreadyPredicted ||
    loading ||
    !!historyError ||
    submitting;

  // Legal balls remaining before the next over
  const ballsUntilLock = upcomingOverUnavailable
    ? 0
    : 6 - (currentBalls % 6);

  const lockProgress = upcomingOverUnavailable
    ? 0
    : ((6 - ballsUntilLock) / 6) * 100;

  // Clear selection when prediction target changes
  useEffect(() => {
    setSelected('');
    setSelectedTarget('');
  }, [targetKey]);

  // Calculate personal prediction statistics
  const totalPoints = history.reduce(
    (sum, item) => sum + (Number(item.points) || 0),
    0
  );

  const correctPredictions = history.filter(
    (item) => item.status === 'correct'
  ).length;

  const incorrectPredictions = history.filter(
    (item) => item.status === 'incorrect'
  ).length;

  const evaluatedPredictions =
    correctPredictions + incorrectPredictions;

  const accuracy = evaluatedPredictions
    ? Math.round(
        (correctPredictions / evaluatedPredictions) * 100
      )
    : null;

  const statsAvailable =
    isAuthenticated && !loading && !historyError;

  // Filter prediction history
  const filteredHistory = history.filter((item) => {
    if (historyFilter === 'all') return true;

    return item.status === historyFilter;
  });

  const getFilterCount = (filter) => {
    if (filter === 'all') return history.length;

    return history.filter(
      (item) => item.status === filter
    ).length;
  };

  // Submit prediction
  const handleSubmit = async (event) => {
    event.preventDefault();

    if (
      predictionDisabled ||
      submittingRef.current ||
      !isAuthenticated ||
      !isFan ||
      !selected ||
      selectedTarget !== targetKey
    ) {
      return;
    }

    submittingRef.current = true;

    setSubmitting(true);
    setSubmitError(null);
    setSubmitSuccess(null);

    try {
      const res = await predictionsApi.submit({
        matchId: DEFAULT_MATCH_ID,
        matchCycle: match.matchCycle,
        innings: match.innings,
        over: upcomingOverIndex,
        prediction: selected,
      });

      const msg =
        res?.message ||
        `Prediction submitted for Over ${upcomingOver}!`;

      setSubmitSuccess(msg);

      toast.success(msg);

      setSelected('');
      setSelectedTarget('');

      if (res?.prediction) {
        setHistory((previous) => [
          res.prediction,

          ...previous.filter(
            (item) => item._id !== res.prediction._id
          ),
        ]);
      }

      await loadData(true);
    } catch (err) {
      const friendly =
        err.message || 'Unable to submit prediction.';

      setSubmitError(friendly);

      toast.error(friendly);

      if (err.status === 409 || err.status === 400) {
        setSelected('');
        setSelectedTarget('');

        await loadData(true);
      }
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  // Prediction status
  const predictionStatus = loading
    ? 'Loading'
    : matchError || historyError
      ? 'Unavailable'
      : upcomingOverUnavailable
        ? 'Closed'
        : alreadyPredicted
          ? 'Already Predicted'
          : 'Open for Predictions';

  const predictionsOpen =
    !loading &&
    !matchError &&
    !historyError &&
    !upcomingOverUnavailable &&
    !alreadyPredicted;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">

      {/* Page header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/10 sm:h-14 sm:w-14">
            <Target className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
          </div>

          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              Over Predictions
            </h1>

            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
              Predict the runs. Earn points. Climb the leaderboard.
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={loading || submitting}
          onClick={() => loadData()}
          className="btn-secondary !py-2 text-xs"
        >
          <RefreshCw
            className={`h-4 w-4 ${
              loading ? 'animate-spin' : ''
            }`}
          />

          Refresh
        </button>
      </div>

      {/* Personal statistics */}
      {isAuthenticated && (
        <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">

          <StatCard
            label="Total Points"
            value={statsAvailable ? totalPoints : '—'}
            icon={Trophy}
            color="text-amber-600 dark:text-amber-400"
            background="bg-amber-500/10"
            description="Points earned"
          />

          <StatCard
            label="Predictions"
            value={statsAvailable ? history.length : '—'}
            icon={Activity}
            color="text-sky-600 dark:text-sky-400"
            background="bg-sky-500/10"
            description="Total submitted"
          />

          <StatCard
            label="Correct"
            value={statsAvailable ? correctPredictions : '—'}
            icon={CheckCircle2}
            color="text-emerald-600 dark:text-emerald-400"
            background="bg-emerald-500/10"
            description="Successful predictions"
          />

          <StatCard
            label="Accuracy"
            value={
              statsAvailable && accuracy !== null
                ? `${accuracy}%`
                : '—'
            }
            icon={TrendingUp}
            color="text-violet-600 dark:text-violet-400"
            background="bg-violet-500/10"
            description="Evaluated predictions"
          />
        </div>
      )}

      {/* Main prediction card */}
      <section className="card relative mb-6 overflow-hidden p-4 sm:p-6">

        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-500 via-teal-400 to-sky-500" />

        {/* Upcoming over banner */}
        <div className="relative mb-6 overflow-hidden rounded-2xl border border-emerald-500/25 bg-gradient-to-br from-emerald-500/10 via-emerald-500/5 to-sky-500/10 p-4 sm:p-6">

          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider ${
                predictionsOpen
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                  : 'border-slate-400/30 bg-slate-500/10 text-slate-600 dark:text-slate-400'
              }`}
            >
              {predictionsOpen ? (
                <span className="h-2 w-2 rounded-full bg-emerald-500 motion-safe:animate-pulse" />
              ) : (
                <Lock className="h-3 w-3" />
              )}

              {predictionStatus}
            </span>

            {match && (
              <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                Innings {match.innings} · Cycle #{match.matchCycle}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                {upcomingOverUnavailable
                  ? 'Match Information'
                  : 'Upcoming Over'}
              </p>

              <h2 className="mt-2 text-xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
                {match
                  ? upcomingOverUnavailable
                    ? `${match.team1} vs ${match.team2}`
                    : `${match.battingTeam || match.team1} — Over ${upcomingOver}`
                  : 'Demo Match Prediction'}
              </h2>

              {match && (
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  {match.team1} vs {match.team2}
                </p>
              )}
            </div>

            {match && (
              <div className="rounded-xl border border-emerald-500/20 bg-white/60 px-5 py-3 dark:bg-navy-950/50">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Current Score
                </p>

                <div className="mt-1 flex items-baseline gap-2">
                  <span className="font-mono text-3xl font-extrabold text-slate-900 dark:text-white">
                    {match.runs ?? '—'}/{match.wickets ?? '—'}
                  </span>

                  <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                    ({match.overs ?? '—'} ov)
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Legal ball countdown */}
          {!upcomingOverUnavailable && (
            <div className="mt-5 border-t border-emerald-500/20 pt-4">
              <div className="mb-2 flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <Clock className="h-4 w-4 text-emerald-500" />

                  Legal balls until target over starts
                </span>

                <span
                  className={`font-mono text-sm font-extrabold ${
                    ballsUntilLock <= 2
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {ballsUntilLock}
                </span>
              </div>

              <div
                role="progressbar"
                aria-label="Current over progress"
                aria-valuemin={0}
                aria-valuemax={6}
                aria-valuenow={6 - ballsUntilLock}
                className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-navy-800"
              >
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    ballsUntilLock <= 2
                      ? 'bg-amber-500'
                      : 'bg-emerald-500'
                  }`}
                  style={{
                    width: `${lockProgress}%`,
                  }}
                />
              </div>

              <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                Wides and no-balls do not reduce this countdown.
              </p>
            </div>
          )}
        </div>

        {/* Guest access */}
        {!isAuthenticated ? (
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center dark:border-slate-800 dark:bg-navy-900">

            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/10">
              <Lock className="h-6 w-6 text-emerald-500" />
            </div>

            <h3 className="font-bold text-slate-900 dark:text-white">
              Join the Prediction Challenge
            </h3>

            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Create a fan account to submit predictions and earn leaderboard points.
            </p>

            <div className="mt-4 flex flex-wrap justify-center gap-3">
              <Link to="/login" className="btn-primary">
                Login
              </Link>

              <Link to="/signup" className="btn-secondary">
                Sign Up
              </Link>
            </div>
          </div>
        ) : !isFan ? (
          /* Admin access */
          <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">

            <Shield className="h-5 w-5 shrink-0 text-amber-500" />

            <div>
              <h3 className="text-sm font-bold text-amber-700 dark:text-amber-300">
                Admin Account
              </h3>

              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Predictions can only be submitted using a fan account.
              </p>
            </div>
          </div>
        ) : (
          /* Prediction form */
          <form onSubmit={handleSubmit} className="space-y-5">

            <div>
              <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                Make Your Prediction
              </h3>

              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Choose the total runs you expect in the upcoming over.
              </p>
            </div>

            {/* Match error */}
            {matchError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-600 dark:text-rose-400"
              >
                <AlertCircle className="h-4 w-4 shrink-0" />

                {matchError}
              </div>
            )}

            {/* History error */}
            {historyError && (
              <div
                role="alert"
                className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-600 dark:text-rose-400"
              >
                Prediction history unavailable. Please refresh before submitting.
              </div>
            )}

            {/* Closed prediction state */}
            {upcomingOverUnavailable &&
              !loading &&
              !matchError && (
                <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-navy-900">
                  <Lock className="h-5 w-5 shrink-0 text-slate-500" />

                  <div>
                    <h4 className="text-sm font-bold text-slate-700 dark:text-slate-200">
                      Predictions Closed
                    </h4>

                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Wait for the next eligible over.
                    </p>
                  </div>
                </div>
              )}

            {/* Already predicted state */}
            {alreadyPredicted && (
              <div
                role="status"
                className="flex items-center gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4"
              >
                <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-500" />

                <div className="min-w-0 flex-1">
                  <h4 className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                    Prediction Submitted
                  </h4>

                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                    Your prediction for Over {upcomingOver} is recorded.
                  </p>
                </div>

                <span className="rounded-lg bg-emerald-500/15 px-3 py-2 font-mono text-lg font-extrabold text-emerald-600 dark:text-emerald-400">
                  {existingPrediction.prediction}
                </span>
              </div>
            )}

            {/* Prediction options */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">

              {PREDICTION_OPTIONS.map((option) => {
                const styles =
                  OPTION_STYLES[option.value] ||
                  OPTION_STYLES['6-10'];

                const Icon = styles.icon;

                const isSelected =
                  selected === option.value &&
                  selectedTarget === targetKey;

                const isSubmitted =
                  alreadyPredicted &&
                  existingPrediction.prediction === option.value;

                const highlighted =
                  isSelected || isSubmitted;

                return (
                  <button
                    key={option.value}
                    type="button"
                    disabled={predictionDisabled}
                    aria-pressed={highlighted}
                    onClick={() => {
                      setSelected(option.value);
                      setSelectedTarget(targetKey);
                      setSubmitError(null);
                      setSubmitSuccess(null);
                    }}
                    className={`relative rounded-2xl border-2 p-4 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:cursor-not-allowed sm:p-5 ${
                      highlighted
                        ? 'border-emerald-500 bg-emerald-500/10 shadow-sm shadow-emerald-500/10'
                        : 'border-slate-200 bg-slate-50 hover:border-emerald-500/50 dark:border-slate-800 dark:bg-navy-900/70'
                    } ${
                      predictionDisabled && !highlighted
                        ? 'opacity-50'
                        : ''
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div
                        className={`flex h-11 w-11 items-center justify-center rounded-xl ${styles.background}`}
                      >
                        <Icon className={`h-5 w-5 ${styles.color}`} />
                      </div>

                      <div
                        className={`flex h-6 w-6 items-center justify-center rounded-full border ${
                          highlighted
                            ? 'border-emerald-500 bg-emerald-500 text-white'
                            : 'border-slate-300 dark:border-slate-700'
                        }`}
                      >
                        {highlighted && (
                          <CheckCircle2 className="h-4 w-4" />
                        )}
                      </div>
                    </div>

                    <p
                      className={`mt-4 font-mono text-3xl font-extrabold ${styles.color}`}
                    >
                      {option.value}
                    </p>

                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Runs
                    </p>

                    <h4 className="mt-3 text-sm font-bold text-slate-900 dark:text-white">
                      {option.label || styles.title}
                    </h4>

                    <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                      {option.description}
                    </p>

                    {isSubmitted && (
                      <span className="mt-3 inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-2 py-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                        <Lock className="h-3 w-3" />

                        Submitted
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Error message */}
            {submitError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-600 dark:text-rose-400"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />

                <span>{submitError}</span>
              </div>
            )}

            {/* Success message */}
            {submitSuccess && (
              <div
                role="status"
                className="flex items-start gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-600 dark:text-emerald-400"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />

                <span>{submitSuccess}</span>
              </div>
            )}

            {/* Reward information */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">

              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/10">
                  <Trophy className="h-5 w-5 text-amber-500" />
                </div>

                <div>
                  <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                    +10 Points
                  </p>

                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    For every correct prediction
                  </p>
                </div>
              </div>

              <button
                type="submit"
                disabled={
                  !selected ||
                  selectedTarget !== targetKey ||
                  predictionDisabled
                }
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />

                    Submitting...
                  </>
                ) : alreadyPredicted ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" />

                    Prediction Submitted
                  </>
                ) : (
                  <>
                    <Target className="h-4 w-4" />

                    {selected &&
                    selectedTarget === targetKey
                      ? `Submit · ${selected} runs`
                      : 'Submit Prediction'}

                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Prediction history */}
      <section className="card overflow-hidden">

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4 dark:border-slate-800 sm:p-5">

          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-500/10">
              <History className="h-5 w-5 text-sky-600 dark:text-sky-400" />
            </div>

            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                My Prediction History
              </h2>

              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Track your predictions and performance
              </p>
            </div>
          </div>

          {statsAvailable && (
            <span className="rounded-full border border-slate-200 bg-slate-100 px-3 py-1.5 font-mono text-xs font-semibold text-slate-600 dark:border-slate-700 dark:bg-navy-900 dark:text-slate-400">
              {history.length} total
            </span>
          )}
        </div>

        <div className="p-4 sm:p-5">

          {!isAuthenticated ? (
            <EmptyState
              icon={Lock}
              title="Login Required"
              description="Sign in to view your submitted predictions, actual over runs, and points earned."
              actionLabel="Go to Login"
              actionTo="/login"
            />
          ) : loading ? (
            <TableSkeleton rows={4} cols={6} />
          ) : historyError ? (
            <EmptyState
              variant="error"
              title="Could Not Load History"
              description={historyError}
              actionLabel="Retry"
              onAction={() => loadData()}
            />
          ) : history.length === 0 ? (
            <EmptyState
              icon={Target}
              title="No Predictions Yet"
              description="Pick a run range above for the upcoming over to start scoring points."
            />
          ) : (
            <>
              {/* History filters */}
              <div className="mb-5 flex flex-wrap gap-2">
                {HISTORY_FILTERS.map((filter) => {
                  const active =
                    historyFilter === filter.value;

                  return (
                    <button
                      key={filter.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        setHistoryFilter(filter.value)
                      }
                      className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                        active
                          ? 'border-emerald-500 bg-emerald-600 text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-emerald-500/40 dark:border-slate-700 dark:bg-navy-900 dark:text-slate-400'
                      }`}
                    >
                      {filter.label}

                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                          active
                            ? 'bg-white/20'
                            : 'bg-slate-200 dark:bg-navy-800'
                        }`}
                      >
                        {getFilterCount(filter.value)}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Filter empty state */}
              {filteredHistory.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 py-10 text-center dark:border-slate-700">

                  <BarChart3 className="mx-auto mb-3 h-8 w-8 text-slate-400" />

                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    No matching predictions
                  </p>

                  <button
                    type="button"
                    onClick={() => setHistoryFilter('all')}
                    className="mt-3 text-xs font-bold text-emerald-600 hover:underline dark:text-emerald-400"
                  >
                    View All Predictions
                  </button>
                </div>
              ) : (
                /* Prediction history table */
                <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">

                  <table className="w-full whitespace-nowrap text-left text-sm">

                    <thead className="bg-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:bg-navy-900 dark:text-slate-400">
                      <tr>
                        <th className="px-4 py-4">
                          Over / Innings
                        </th>

                        <th className="px-4 py-4">
                          Prediction
                        </th>

                        <th className="px-4 py-4">
                          Status
                        </th>

                        <th className="px-4 py-4 text-right">
                          Actual Runs
                        </th>

                        <th className="px-4 py-4 text-right">
                          Points
                        </th>

                        <th className="px-4 py-4 text-right">
                          Submitted
                        </th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">

                      {filteredHistory.map((item, index) => {
                        const statusKey = String(
                          item.status || 'pending'
                        ).toLowerCase();

                        const meta =
                          STATUS_BADGE[statusKey] ||
                          STATUS_BADGE.pending;

                        const StatusIcon = meta.icon;

                        const overLabel =
                          Number.isSafeInteger(item.over)
                            ? item.over + 1
                            : '—';

                        return (
                          <tr
                            key={item._id || item.id || index}
                            className="transition-colors hover:bg-slate-50 dark:hover:bg-navy-900/50"
                          >
                            <td className="px-4 py-4">
                              <p className="font-bold text-slate-900 dark:text-white">
                                Over {overLabel}
                              </p>

                              <p className="mt-1 text-[10px] text-slate-500 dark:text-slate-400">
                                Innings {item.innings ?? '—'}
                                {' · '}
                                Cycle {item.matchCycle ?? '—'}
                              </p>
                            </td>

                            <td className="px-4 py-4">
                              <span className="rounded-lg border border-slate-200 bg-slate-100 px-3 py-1.5 font-mono text-xs font-bold text-slate-900 dark:border-slate-700 dark:bg-navy-900 dark:text-white">
                                {item.prediction}
                              </span>
                            </td>

                            <td className="px-4 py-4">
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${meta.cls}`}
                              >
                                <StatusIcon className="h-3.5 w-3.5" />

                                {meta.label}
                              </span>
                            </td>

                            <td className="px-4 py-4 text-right font-mono font-semibold text-slate-700 dark:text-slate-300">
                              {item.actualRuns ?? '—'}
                            </td>

                            <td className="px-4 py-4 text-right">
                              <span
                                className={`font-mono text-sm font-extrabold ${
                                  Number(item.points) > 0
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : 'text-slate-500 dark:text-slate-400'
                                }`}
                              >
                                {Number(item.points) > 0
                                  ? `+${item.points}`
                                  : item.points ?? 0}
                              </span>
                            </td>

                            <td className="px-4 py-4 text-right text-xs text-slate-500 dark:text-slate-400">
                              {formatDateTime(item.createdAt) || '—'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="mt-4 flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                <span>
                  Showing {filteredHistory.length} of {history.length} predictions
                </span>

                <span className="flex items-center gap-1">
                  <RefreshCw className="h-3 w-3" />

                  Auto refresh
                </span>
              </div>
            </>
          )}
        </div>
      </section>

      {/* How predictions work */}
      <section className="card mt-6 p-4 sm:p-6">

        <h2 className="mb-4 flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
          <Trophy className="h-5 w-5 text-amber-500" />

          How It Works
        </h2>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">

          {[
            {
              number: '01',
              icon: Target,
              title: 'Choose Your Prediction',
              description:
                'Select a run range for the upcoming over.',
            },
            {
              number: '02',
              icon: Lock,
              title: 'Prediction Locks',
              description:
                'Your prediction locks when the target over begins.',
            },
            {
              number: '03',
              icon: Trophy,
              title: 'Earn Points',
              description:
                'Get 10 points when your prediction is correct.',
            },
          ].map((step) => {
            const Icon = step.icon;

            return (
              <div
                key={step.number}
                className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-navy-900"
              >
                <div className="flex items-center justify-between">
                  <Icon className="h-5 w-5 text-emerald-500" />

                  <span className="font-mono text-xl font-extrabold text-slate-300 dark:text-slate-700">
                    {step.number}
                  </span>
                </div>

                <h3 className="mt-3 text-sm font-bold text-slate-900 dark:text-white">
                  {step.title}
                </h3>

                <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  {step.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}