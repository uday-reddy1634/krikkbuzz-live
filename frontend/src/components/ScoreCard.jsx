import { useState } from 'react';

import {
  Flag,
  RefreshCw,
  Wifi,
  WifiOff,
  Loader2,
  Activity,
  Trophy,
  Target,
  Clock,
  ChevronDown,
} from 'lucide-react';

import {
  formatOvers,
  getCurrentRunRate,
  getRequiredRunRate,
  getTeamAbbr,
} from '../utils/formatters';

// Country codes for dynamic flags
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
  italy: 'it',
  germany: 'de',
  japan: 'jp',
  qatar: 'qa',
  kuwait: 'kw',
  bahrain: 'bh',
  'saudi arabia': 'sa',
  thailand: 'th',
  indonesia: 'id',
  china: 'cn',
  france: 'fr',
  spain: 'es',
  portugal: 'pt',
  belgium: 'be',
  denmark: 'dk',
  norway: 'no',
  sweden: 'se',
  finland: 'fi',
  austria: 'at',
  switzerland: 'ch',
  greece: 'gr',
  nigeria: 'ng',
  tanzania: 'tz',
  rwanda: 'rw',
  botswana: 'bw',
  mozambique: 'mz',
  malawi: 'mw',
  ghana: 'gh',
  sierra_leone: 'sl',
  'sierra leone': 'sl',
  fiji: 'fj',
  samoa: 'ws',
  vanuatu: 'vu',
  'papua new guinea': 'pg',
  philippines: 'ph',
  maldives: 'mv',
  bhutan: 'bt',
  myanmar: 'mm',
  argentina: 'ar',
  brazil: 'br',
  mexico: 'mx',
  chile: 'cl',
  peru: 'pe',
  israel: 'il',
  turkey: 'tr',
  cyprus: 'cy',
  malta: 'mt',
  romania: 'ro',
  bulgaria: 'bg',
  hungary: 'hu',
  croatia: 'hr',
  serbia: 'rs',
  estonia: 'ee',
  czechia: 'cz',
  'czech republic': 'cz',
  luxembourg: 'lu',
  jersey: 'je',
  guernsey: 'gg',
  'isle of man': 'im',
  bermuda: 'bm',
  'cayman islands': 'ky',
};

// Automatically resolve country names
const getTeamFlag = (team) => {
  const name = String(team || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');

  let code = TEAM_CODES[name];

  // Support additional countries using ISO country names
  if (!code && name) {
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
          const regionCode = String.fromCharCode(
            first,
            second
          );

          const regionName = regionNames.of(regionCode);

          if (
            regionName &&
            regionName.toLowerCase() === name
          ) {
            code = regionCode.toLowerCase();
            break;
          }
        }

        if (code) break;
      }
    } catch {
      return null;
    }
  }

  return code
    ? `https://flagcdn.com/w160/${code}.png`
    : null;
};

const CONNECTION_META = {
  connected: {
    label: 'Live WS',
    icon: Wifi,
    classes:
      'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  },
  connecting: {
    label: 'Connecting',
    icon: Loader2,
    classes:
      'border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400',
    spin: true,
  },
  reconnecting: {
    label: 'Reconnecting',
    icon: Loader2,
    classes:
      'border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400',
    spin: true,
  },
  disconnected: {
    label: 'Offline',
    icon: WifiOff,
    classes:
      'border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400',
  },
};

// Reusable country flag component
function TeamFlag({ team }) {
  const [failedFlag, setFailedFlag] = useState(null);

  const flag = getTeamFlag(team);

  return (
    <div className="flex h-14 w-16 items-center justify-center rounded-xl border border-slate-200 bg-white p-2 shadow-sm dark:border-slate-700 dark:bg-navy-800 sm:h-16 sm:w-20">
      {flag && failedFlag !== flag ? (
        <img
          src={flag}
          alt={`${team} flag`}
          className="h-full w-full rounded-sm object-contain"
          onError={() => setFailedFlag(flag)}
        />
      ) : (
        <span className="text-sm font-bold text-slate-700 dark:text-slate-200">
          {getTeamAbbr(team || 'TBD')}
        </span>
      )}
    </div>
  );
}

// Individual team panel
function TeamPanel({
  team,
  active,
  score,
  overs,
  label,
}) {
  return (
    <div
      className={`relative flex min-w-0 flex-col items-center rounded-2xl border p-3 text-center transition-all sm:p-5 ${
        active
          ? 'border-emerald-500/40 bg-emerald-500/10 shadow-lg shadow-emerald-500/5'
          : 'border-slate-200 bg-white/60 dark:border-slate-800 dark:bg-navy-900/60'
      }`}
    >
      <TeamFlag key={team} team={team} />

      <h3 className="mt-3 break-words text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white sm:text-lg">
        {team || 'TBD'}
      </h3>

      <span
        className={`mt-2 rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider ${
          active
            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
            : 'bg-slate-100 text-slate-500 dark:bg-navy-800 dark:text-slate-400'
        }`}
      >
        {label}
      </span>

      <div
        className={`mt-3 font-mono text-2xl font-extrabold tracking-tight sm:text-5xl ${
          active
            ? 'text-emerald-600 dark:text-emerald-400'
            : 'text-slate-900 dark:text-white'
        }`}
      >
        {score}
      </div>

      <p className="mt-2 text-xs font-medium text-slate-500 dark:text-slate-400 sm:text-sm">
        {overs || '—'}
      </p>
    </div>
  );
}

// Reusable statistics card
function StatTile({
  label,
  value,
  highlight = false,
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white/70 p-3 text-center dark:border-slate-800 dark:bg-navy-900/70">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 sm:text-xs">
        {label}
      </p>

      <p
        className={`mt-1 font-mono text-xl font-bold ${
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

// Reusable progress bar
function ProgressBar({
  label,
  value,
  percentage,
  icon: Icon,
}) {
  return (
    <div className="mt-5">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
          <Icon className="h-4 w-4 text-emerald-500" />
          {label}
        </span>

        <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
          {value}
        </span>
      </div>

      <div
        role="progressbar"
        aria-label={label}
        aria-valuenow={Math.round(percentage)}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-navy-700"
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-emerald-600 to-teal-400 transition-all duration-500"
          style={{
            width: `${percentage}%`,
          }}
        />
      </div>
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
    totalOvers,
    status,
    lastSeq,
    result,
  } = match;

  const normalizedStatus = String(
    status || ''
  ).toLowerCase();

  const isLive = [
    'live',
    'in_progress',
    'ongoing',
  ].includes(normalizedStatus);

  const isCompleted =
    ['completed', 'finished'].includes(
      normalizedStatus
    ) || Boolean(result);

  const displayOvers = formatOvers(overs, balls);

  const crr = getCurrentRunRate(
    Number(runs),
    Number(balls)
  );

  const rrr = getRequiredRunRate(match);

  const hasTarget =
    target !== undefined &&
    target !== null &&
    Number(target) > 0;

  const isChase =
    Number(innings) === 2 && hasTarget;

  const runsNeeded = hasTarget
    ? Math.max(0, Number(target) - Number(runs))
    : null;

  const totalBalls = Number(totalOvers || 0) * 6;

  const ballsRemaining =
    totalOvers !== undefined && totalOvers !== null
      ? Math.max(0, totalBalls - Number(balls))
      : null;

  const oversProgress =
    totalBalls > 0
      ? Math.min(
          100,
          Math.max(
            0,
            (Number(balls) / totalBalls) * 100
          )
        )
      : 0;

  const chaseProgress = isChase
    ? Math.min(
        100,
        Math.max(
          0,
          (Number(runs) / Number(target)) * 100
        )
      )
    : 0;

  const conn =
    CONNECTION_META[connectionStatus] ||
    CONNECTION_META.disconnected;

  const ConnIcon = conn.icon;

  const getTeamData = (team) => {
    if (team && team === battingTeam) {
      return {
        active: isLive && !isCompleted,
        score: `${runs}/${wickets}`,
        overs: `${displayOvers} / ${totalOvers ?? '—'} overs`,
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
      overs: 'Yet to bat',
      label: 'Bowling',
    };
  };

  const team1Data = getTeamData(team1);
  const team2Data = getTeamData(team2);

  return (
    <section
      aria-label="Live match scorecard"
      className="card relative overflow-hidden bg-gradient-to-br from-white via-slate-50 to-emerald-50/70 p-4 dark:from-navy-800 dark:via-navy-900 dark:to-emerald-950/30 sm:p-6"
    >
      {/* Top gradient accent */}
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-600" />

      {/* Match header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-bold uppercase tracking-wide ${
              isLive && !isCompleted
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                : 'border-slate-300 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-navy-900 dark:text-slate-300'
            }`}
          >
            {isLive && !isCompleted && (
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75 motion-reduce:animate-none" />

                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
            )}

            {isCompleted
              ? 'Completed'
              : isLive
                ? 'Live Match'
                : status || 'Scheduled'}
          </span>

          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Innings {innings}
          </span>
        </div>

        {/* Connection controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={
              connectionStatus === 'disconnected'
                ? onReconnect
                : undefined
            }
            title={
              connectionStatus === 'disconnected'
                ? 'Reconnect WebSocket'
                : 'WebSocket connection status'
            }
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium ${conn.classes}`}
          >
            <ConnIcon
              className={`h-3.5 w-3.5 ${
                conn.spin ? 'animate-spin' : ''
              }`}
            />

            {conn.label}
          </button>

          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              aria-label="Refresh match"
              className="rounded-full border border-slate-200 p-2 text-slate-500 transition-colors hover:bg-emerald-500/10 hover:text-emerald-500 dark:border-slate-700 dark:text-slate-400"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Match information */}
      <div className="mb-5 mt-5 text-center">
        <p className="text-[11px] font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
          {Number(totalOvers) === 20
            ? 'T20 Cricket'
            : 'Cricket'}

          {matchId === 'demo' && ' · Demo Match'}
        </p>

        <h2 className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white sm:text-2xl">
          {team1 || 'Team 1'} vs {team2 || 'Team 2'}
        </h2>

        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Live Match Centre
        </p>
      </div>

      {/* Dynamic teams and country flags */}
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:gap-4">
        <TeamPanel
          team={team1}
          {...team1Data}
        />

        <div className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-slate-100 text-[10px] font-extrabold text-slate-500 dark:border-slate-700 dark:bg-navy-800 dark:text-slate-400 sm:h-10 sm:w-10 sm:text-xs">
          VS
        </div>

        <TeamPanel
          team={team2}
          {...team2Data}
        />
      </div>

      {/* Match statistics */}
      <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
        <StatTile
          label="Current RR"
          value={crr}
        />

        <StatTile
          label="Target"
          value={hasTarget ? target : '—'}
        />

        <StatTile
          label="Required RR"
          value={
            isChase && !isCompleted
              ? rrr ?? '—'
              : '—'
          }
          highlight
        />

        <StatTile
          label="Legal Balls"
          value={balls}
        />
      </div>

      {/* Innings progress */}
      {totalBalls > 0 && (
        <ProgressBar
          label="Innings Progress"
          value={`${displayOvers} / ${totalOvers} overs`}
          percentage={oversProgress}
          icon={Activity}
        />
      )}

      {/* Chase progress */}
      {isChase && (
        <ProgressBar
          label="Chase Progress"
          value={`${runs} / ${target} runs`}
          percentage={chaseProgress}
          icon={Target}
        />
      )}

      {/* Match result or chase equation */}
      {result ? (
        <div className="mt-5 flex items-center justify-center gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-center text-sm font-bold text-amber-700 dark:text-amber-400">
          <Trophy className="h-5 w-5 shrink-0" />

          {result}
        </div>
      ) : isChase && ballsRemaining !== null && !isCompleted ? (
        <div className="mt-5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-center">
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            {battingTeam} need{' '}

            <span className="font-mono text-lg font-extrabold text-emerald-600 dark:text-emerald-400">
              {runsNeeded}
            </span>{' '}

            {runsNeeded === 1 ? 'run' : 'runs'} from{' '}

            <span className="font-mono text-lg font-extrabold text-emerald-600 dark:text-emerald-400">
              {ballsRemaining}
            </span>{' '}

            legal{' '}
            {ballsRemaining === 1 ? 'ball' : 'balls'}
          </p>
        </div>
      ) : (
        <div className="mt-5 flex items-center justify-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
          <Flag className="h-4 w-4 shrink-0" />

          {battingTeam || 'TBD'}{' '}

          {isLive && !isCompleted
            ? 'are batting'
            : '—'}{' '}

          · Innings {innings}
        </div>
      )}

      {/* Technical details */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-3 dark:border-slate-800">
        <details className="text-xs text-slate-500 dark:text-slate-400">
          <summary className="flex cursor-pointer list-none items-center gap-1 font-medium">
            Match Details

            <ChevronDown className="h-3 w-3" />
          </summary>

          <div className="mt-2 space-y-1 font-mono text-[11px]">
            <p>Match ID: {matchId || '—'}</p>

            <p>Cycle: #{matchCycle ?? '—'}</p>

            <p>Sequence: {lastSeq ?? 0}</p>
          </div>
        </details>

        {lastUpdated && (
          <span className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            <Clock className="h-3.5 w-3.5" />

            Updated{' '}

            {new Date(lastUpdated).toLocaleTimeString(
              [],
              {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              }
            )}
          </span>
        )}
      </div>
    </section>
  );
}