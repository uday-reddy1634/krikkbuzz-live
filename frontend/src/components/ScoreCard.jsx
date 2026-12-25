import { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';

import {
  Wifi,
  WifiOff,
  Loader2,
  RefreshCw,
  Trophy,
  ChevronDown,
  Clock,
} from 'lucide-react';

import {
  formatOvers,
  getCurrentRunRate,
  getRequiredRunRate,
  getTeamAbbr,
} from '../utils/formatters';

const TEAM_CODES = {
  india: 'in',
  australia: 'au',
  england: 'gb-eng',
  pakistan: 'pk',
  'new zealand': 'nz',
  'south africa': 'za',
  'sri lanka': 'lk',
  bangladesh: 'bd',
  afghanistan: 'af',
  ireland: 'ie',
  scotland: 'gb-sct',
  wales: 'gb-wls',
  zimbabwe: 'zw',
  netherlands: 'nl',
  nepal: 'np',
  uae: 'ae',
  'united arab emirates': 'ae',
  usa: 'us',
  'united states': 'us',
  'united states of america': 'us',
  canada: 'ca',
  oman: 'om',
  namibia: 'na',
  kenya: 'ke',
  uganda: 'ug',
  hongkong: 'hk',
  'hong kong': 'hk',
  singapore: 'sg',
  malaysia: 'my',
  'papua new guinea': 'pg',
  sierra_leone: 'sl',
};

const flagCache = new Map();

// Resolve flags for country names
function getTeamFlag(team) {
  const name = String(team || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');

  if (flagCache.has(name)) {
    return flagCache.get(name);
  }

  let countryCode = TEAM_CODES[name];

  if (!countryCode && name) {
    try {
      const regionNames = new Intl.DisplayNames(
        ['en'],
        {
          type: 'region',
          fallback: 'none',
        }
      );

      for (let first = 65; first <= 90; first++) {
        for (let second = 65; second <= 90; second++) {
          const code = String.fromCharCode(first, second);

          if (regionNames.of(code)?.toLowerCase() === name) {
            countryCode = code.toLowerCase();
            break;
          }
        }

        if (countryCode) break;
      }
    } catch {
      countryCode = null;
    }
  }

  const flag = countryCode
    ? `https://flagcdn.com/w80/${countryCode}.png`
    : null;

  flagCache.set(name, flag);

  return flag;
}

const CONNECTION_META = {
  connected: {
    label: 'Live WS',
    icon: Wifi,
    color: 'text-emerald-600 dark:text-emerald-400',
  },

  connecting: {
    label: 'Connecting',
    icon: Loader2,
    color: 'text-amber-500',
    spin: true,
  },

  reconnecting: {
    label: 'Reconnecting',
    icon: Loader2,
    color: 'text-amber-500',
    spin: true,
  },

  disconnected: {
    label: 'Offline',
    icon: WifiOff,
    color: 'text-rose-500',
  },
};

// Compact team flag
function TeamFlag({ team }) {
  const [failed, setFailed] = useState(false);

  const flag = getTeamFlag(team);

  return (
    <div className="flex h-8 w-11 shrink-0 items-center justify-center overflow-hidden rounded-md border border-slate-200 bg-white p-0.5 dark:border-slate-700 sm:h-9 sm:w-12">
      {flag && !failed ? (
        <img
          src={flag}
          alt={`${team} flag`}
          className="h-full w-full object-contain"
          onError={() => setFailed(true)}
        />
      ) : (
        <span className="text-xs font-bold text-slate-700">
          {getTeamAbbr(team)}
        </span>
      )}
    </div>
  );
}

// Horizontal team score row
function TeamRow({
  team,
  score,
  overs,
  active,
  label,
}) {
  return (
    <div
      className={`flex min-w-0 items-center justify-between gap-3 rounded-lg border px-3 py-2.5 transition-colors ${
        active
          ? 'border-emerald-500/30 bg-emerald-500/10'
          : 'border-transparent'
      }`}
    >
      <div className="flex min-w-0 items-center gap-3">
        <TeamFlag key={team} team={team} />

        <div className="min-w-0">
          <h3 className="break-words text-sm font-bold text-slate-900 dark:text-white sm:text-base">
            {team || 'TBD'}
          </h3>

          <span
            className={`flex items-center gap-1 text-[10px] font-semibold ${
              active
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {active && (
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 motion-safe:animate-pulse" />
            )}

            {label}
          </span>
        </div>
      </div>

      <div className="shrink-0 text-right">
        <div
          className={`font-mono text-xl font-extrabold tabular-nums sm:text-2xl ${
            active
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-slate-900 dark:text-white'
          }`}
        >
          <span
            key={String(score)}
            className="score-update inline-block"
          >
            {score}
          </span>
        </div>

        {overs && (
          <p className="text-[10px] text-slate-500 dark:text-slate-400 sm:text-xs">
            {overs}
          </p>
        )}
      </div>
    </div>
  );
}

// Compact statistics
function Stat({ label, value, highlight }) {
  return (
    <div className="min-w-0 text-center">
      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
        {label}
      </p>

      <p
        className={`mt-0.5 font-mono text-sm font-extrabold sm:text-base ${
          highlight
            ? 'text-emerald-600 dark:text-emerald-400'
            : 'text-slate-900 dark:text-white'
        }`}
      >
        {value}
      </p>
    </div>
  );
}

export default function ScoreCard({
  match,
  connectionStatus = 'disconnected',
  onRefresh,
  onReconnect,
  lastUpdated,
}) {
  const previousWinner = useRef(null);

  const winnerKey =
    ['completed', 'finished'].includes(
      String(match?.status || '').toLowerCase()
    ) &&
    /\bwon\b/i.test(match?.result || '')
      ? `${match.matchId}-${match.matchCycle}-${match.result}`
      : null;

  // Winner celebration
  useEffect(() => {
    const previous = previousWinner.current;

    previousWinner.current = { winnerKey };

    if (
      !previous ||
      !winnerKey ||
      previous.winnerKey === winnerKey
    ) {
      return;
    }

    confetti({
      particleCount: 120,
      spread: 80,
      origin: { y: 0.45 },
      colors: [
        '#10b981',
        '#facc15',
        '#38bdf8',
        '#f97316',
        '#ffffff',
      ],
      disableForReducedMotion: true,
    });
  }, [winnerKey]);

  if (!match) return null;

  const {
    matchId,
    matchCycle,
    team1,
    team2,
    battingTeam,
    bowlingTeam,
    runs = 0,
    wickets = 0,
    balls = 0,
    overs,
    innings = 1,
    target,
    totalOvers = 20,
    status,
    lastSeq,
    result,
  } = match;

  const normalizedStatus = String(
    status || ''
  ).toLowerCase();

  const isCompleted =
    ['completed', 'finished'].includes(normalizedStatus) ||
    Boolean(result);

  const isLive =
    ['live', 'in_progress', 'ongoing'].includes(
      normalizedStatus
    ) && !isCompleted;

  const hasTarget =
    target !== null &&
    target !== undefined &&
    Number(target) > 0;

  const isChase =
    Number(innings) === 2 && hasTarget;

  const displayOvers = formatOvers(overs, balls);

  const crr = getCurrentRunRate(
    Number(runs),
    Number(balls)
  );

  const rrr = getRequiredRunRate(match);

  const totalBalls = Number(totalOvers) * 6;

  const ballsRemaining = Math.max(
    0,
    totalBalls - Number(balls)
  );

  const runsNeeded = hasTarget
    ? Math.max(0, Number(target) - Number(runs))
    : null;

  const inningsProgress = totalBalls > 0
    ? Math.min(
        100,
        Math.max(0, (Number(balls) / totalBalls) * 100)
      )
    : 0;

  const chaseProgress = isChase
    ? Math.min(
        100,
        Math.max(0, (Number(runs) / Number(target)) * 100)
      )
    : 0;

  const progress = isChase
    ? chaseProgress
    : inningsProgress;

  const conn =
    CONNECTION_META[connectionStatus] ||
    CONNECTION_META.disconnected;

  const ConnIcon = conn.icon;

  function getTeamData(team) {
    if (team === battingTeam) {
      return {
        active: isLive,
        score: `${runs}/${wickets}`,
        overs: `${displayOvers} / ${totalOvers} ov`,
        label: isCompleted
          ? 'Final Score'
          : 'Batting',
      };
    }

    if (isChase && team === bowlingTeam) {
      return {
        active: false,
        score: Number(target) - 1,
        overs: '1st innings total',
        label: isCompleted
          ? 'Final Score'
          : 'Bowling',
      };
    }

    return {
      active: false,
      score: '—',
      overs: '',
      label: 'Yet to bat',
    };
  }

  return (
    <section
      aria-label="Live match scoreboard"
      className="compact-scorecard card relative overflow-hidden p-3 sm:p-4"
    >
      {/* Accent */}
      <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-emerald-500 to-teal-400" />

      {/* Compact header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${
              isCompleted
                ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                : isLive
                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                  : 'bg-slate-500/10 text-slate-500'
            }`}
          >
            {isLive && (
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 motion-safe:animate-pulse" />
            )}

            {isCompleted
              ? 'Completed'
              : isLive
                ? 'Live'
                : status || 'Scheduled'}
          </span>

          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {Number(totalOvers) === 20 ? 'T20' : 'Cricket'}
            {' · '}
            Innings {innings}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={
              connectionStatus === 'disconnected'
                ? onReconnect
                : undefined
            }
            className={`flex items-center gap-1 text-[11px] font-semibold ${conn.color}`}
          >
            <ConnIcon
              className={`h-3.5 w-3.5 ${
                conn.spin
                  ? 'motion-safe:animate-spin'
                  : ''
              }`}
            />

            {conn.label}
          </button>

          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              aria-label="Refresh scoreboard"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-emerald-500/10 hover:text-emerald-500 dark:text-slate-400"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Teams */}
      <div className="mt-3 space-y-1">
        <TeamRow
          team={team1}
          {...getTeamData(team1)}
        />

        <TeamRow
          team={team2}
          {...getTeamData(team2)}
        />
      </div>

      {/* Run rate statistics */}
      <div className="mt-3 grid grid-cols-4 divide-x divide-slate-200 border-y border-slate-200 py-2.5 dark:divide-slate-800 dark:border-slate-800">
        <Stat
          label="CRR"
          value={crr}
          highlight
        />

        <Stat
          label="RRR"
          value={
            isChase && !isCompleted
              ? rrr ?? '—'
              : '—'
          }
          highlight
        />

        <Stat
          label="Target"
          value={hasTarget ? target : '—'}
        />

        <Stat
          label="Balls"
          value={balls}
        />
      </div>

      {/* Compact match result */}
      {result ? (
        <div
          key={`${matchCycle}-${result}`}
          role="status"
          className="winner-card mt-3 flex items-center justify-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-center"
        >
          {winnerKey && (
            <span aria-hidden="true">🎉</span>
          )}

          <Trophy className="winner-trophy h-5 w-5 shrink-0 text-amber-500" />

          <p className="text-sm font-bold text-amber-700 dark:text-amber-400">
            {result}
          </p>

          {winnerKey && (
            <span aria-hidden="true">🎊</span>
          )}
        </div>
      ) : isChase ? (
        <div className="mt-3 rounded-lg bg-emerald-500/10 px-3 py-2">
          <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
            {battingTeam} need {runsNeeded}{' '}
            {runsNeeded === 1 ? 'run' : 'runs'} in{' '}
            {ballsRemaining}{' '}
            {ballsRemaining === 1 ? 'ball' : 'balls'}
          </p>
        </div>
      ) : (
        <div className="mt-3 rounded-lg bg-emerald-500/10 px-3 py-2">
          <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            {battingTeam || 'TBD'} batting ·{' '}
            {Math.max(0, 10 - Number(wickets))} wickets remaining
          </p>
        </div>
      )}

      {/* Compact progress bar */}
      <div className="mt-3">
        <div className="mb-1.5 flex items-center justify-between text-[10px] font-medium text-slate-500 dark:text-slate-400">
          <span>
            {isChase ? 'Chase progress' : 'Innings progress'}
          </span>

          <span>
            {isChase
              ? `${runs}/${target} runs`
              : `${displayOvers}/${totalOvers} ov`}
          </span>
        </div>

        <div
          role="progressbar"
          aria-label={
            isChase
              ? 'Chase progress'
              : 'Innings progress'
          }
          aria-valuenow={Math.round(progress)}
          aria-valuemin={0}
          aria-valuemax={100}
          className="h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-600 to-teal-400 transition-all duration-500 motion-reduce:transition-none"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Technical details */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-500 dark:text-slate-400">
        <details>
          <summary className="flex cursor-pointer list-none items-center gap-1">
            Match Details
            <ChevronDown className="h-3 w-3" />
          </summary>

          <div className="mt-2 space-y-1 font-mono">
            <p>ID: {matchId || '—'}</p>
            <p>Cycle: #{matchCycle ?? '—'}</p>
            <p>Sequence: {lastSeq ?? 0}</p>
            <p>Source: Simulated cricket match</p>
          </div>
        </details>

        {lastUpdated && (
          <span className="flex items-center gap-1">
            <Clock className="h-3 w-3" />

            {new Date(lastUpdated).toLocaleTimeString()}
          </span>
        )}
      </div>
    </section>
  );
}