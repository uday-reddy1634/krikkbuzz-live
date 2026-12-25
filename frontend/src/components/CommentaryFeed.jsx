import { useState } from 'react';

import {
  MessageSquareText,
  RotateCw,
  Radio,
  Activity,
  Zap,
  Target,
  AlertCircle,
  Sparkles,
} from 'lucide-react';

import {
  getBallBadge,
  getBallKey,
} from '../utils/formatters';

const DELIVERY_STYLES = {
  wicket: {
    title: 'WICKET!',
    badge: 'bg-rose-600 text-white',
    card: 'border-rose-500/30 bg-rose-500/5',
    text: 'text-rose-600 dark:text-rose-400',
    line: 'bg-rose-500',
  },

  six: {
    title: 'SIX!',
    badge: 'bg-violet-600 text-white',
    card: 'border-violet-500/30 bg-violet-500/5',
    text: 'text-violet-600 dark:text-violet-400',
    line: 'bg-violet-500',
  },

  four: {
    title: 'FOUR!',
    badge: 'bg-emerald-600 text-white',
    card: 'border-emerald-500/30 bg-emerald-500/5',
    text: 'text-emerald-600 dark:text-emerald-400',
    line: 'bg-emerald-500',
  },

  extra: {
    title: 'Extra',
    badge: 'bg-amber-500 text-white',
    card: 'border-amber-500/30 bg-amber-500/5',
    text: 'text-amber-600 dark:text-amber-400',
    line: 'bg-amber-500',
  },

  dot: {
    title: 'Dot Ball',
    badge:
      'bg-slate-200 text-slate-600 dark:bg-navy-700 dark:text-slate-300',
    card:
      'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-navy-900/60',
    text: 'text-slate-500 dark:text-slate-400',
    line: 'bg-slate-400',
  },

  run: {
    title: 'Runs Scored',
    badge:
      'bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300',
    card:
      'border-slate-200 bg-white dark:border-slate-800 dark:bg-navy-900/60',
    text: 'text-sky-600 dark:text-sky-400',
    line: 'bg-sky-500',
  },

  neutral: {
    title: 'Delivery',
    badge:
      'bg-slate-200 text-slate-700 dark:bg-navy-700 dark:text-slate-300',
    card:
      'border-slate-200 bg-white dark:border-slate-800 dark:bg-navy-900/60',
    text: 'text-slate-600 dark:text-slate-400',
    line: 'bg-slate-400',
  },
};

const FILTERS = [
  { id: 'all', label: 'All', icon: Activity },
  { id: 'boundaries', label: 'Boundaries', icon: Zap },
  { id: 'wickets', label: 'Wickets', icon: Target },
  { id: 'extras', label: 'Extras', icon: AlertCircle },
];

const matchesFilter = (ball, filter) => {
  const badge = getBallBadge(ball);

  if (filter === 'boundaries') {
    return ['four', 'six'].includes(badge.variant);
  }

  if (filter === 'wickets') {
    return badge.variant === 'wicket';
  }

  if (filter === 'extras') {
    return badge.variant === 'extra';
  }

  return true;
};

const getDeliveryTitle = (ball, badge) => {
  const extra = String(ball.extra || '')
    .trim()
    .toLowerCase();

  if (badge.variant === 'extra') {
    if (['wide', 'wd'].includes(extra)) {
      return 'WIDE BALL';
    }

    if (['no-ball', 'no ball', 'nb'].includes(extra)) {
      return 'NO BALL';
    }

    return 'EXTRA';
  }

  if (badge.variant === 'run') {
    const runs = Number(ball.runs);

    if (runs === 1) return 'Single';
    if (runs === 2) return 'Two Runs';
    if (runs === 3) return 'Three Runs';

    return `${runs} Runs`;
  }

  return DELIVERY_STYLES[badge.variant]?.title || 'Delivery';
};

function StatCard({ label, value, variant = 'neutral' }) {
  const styles = {
    neutral: {
      card: 'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-navy-900',
      text: 'text-slate-600 dark:text-slate-300',
    },
    emerald: {
      card: 'border-emerald-500/20 bg-emerald-500/5',
      text: 'text-emerald-600 dark:text-emerald-400',
    },
    rose: {
      card: 'border-rose-500/20 bg-rose-500/5',
      text: 'text-rose-600 dark:text-rose-400',
    },
    amber: {
      card: 'border-amber-500/20 bg-amber-500/5',
      text: 'text-amber-600 dark:text-amber-400',
    },
  };

  const style = styles[variant];

  return (
    <div className={`rounded-xl border p-3 text-center ${style.card}`}>
      <p className={`text-[10px] font-semibold uppercase tracking-wider ${style.text}`}>
        {label}
      </p>

      <p className={`mt-1 font-mono text-xl font-bold ${style.text}`}>
        {value}
      </p>
    </div>
  );
}

export default function CommentaryFeed({ balls = [] }) {
  const [activeFilter, setActiveFilter] = useState('all');

  const ordered = [...balls].reverse();

  const latestBall = ordered[0];

  const filteredBalls = ordered.filter((ball) =>
    matchesFilter(ball, activeFilter)
  );

  const boundaryCount = ordered.filter((ball) =>
    matchesFilter(ball, 'boundaries')
  ).length;

  const wicketCount = ordered.filter((ball) =>
    matchesFilter(ball, 'wickets')
  ).length;

  const extraCount = ordered.filter((ball) =>
    matchesFilter(ball, 'extras')
  ).length;

  const filterCounts = {
    all: ordered.length,
    boundaries: boundaryCount,
    wickets: wicketCount,
    extras: extraCount,
  };

  return (
    <section
      aria-label="Ball-by-ball commentary"
      className="card relative overflow-hidden p-4 sm:p-5"
    >
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-500 via-teal-400 to-sky-500" />

      {/* Header */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/10">
            <MessageSquareText className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
          </div>

          <div>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white sm:text-lg">
              Ball-by-Ball Commentary
            </h2>

            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Follow every delivery
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5">
          <Radio className="h-3.5 w-3.5 text-emerald-500" />

          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            Match Feed
          </span>
        </div>
      </div>

      {/* Statistics */}
      <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <StatCard label="Deliveries" value={ordered.length} />

        <StatCard
          label="Boundaries"
          value={boundaryCount}
          variant="emerald"
        />

        <StatCard
          label="Wickets"
          value={wicketCount}
          variant="rose"
        />

        <StatCard
          label="Extras"
          value={extraCount}
          variant="amber"
        />
      </div>

      {/* Filters */}
      <div className="mb-4 flex flex-wrap gap-2 border-b border-slate-200 pb-4 dark:border-slate-800">
        {FILTERS.map((filter) => {
          const Icon = filter.icon;
          const selected = activeFilter === filter.id;

          return (
            <button
              key={filter.id}
              type="button"
              aria-pressed={selected}
              onClick={() => setActiveFilter(filter.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                selected
                  ? 'border-emerald-500 bg-emerald-600 text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-emerald-500/40 hover:text-emerald-600 dark:border-slate-700 dark:bg-navy-900 dark:text-slate-400'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />

              {filter.label}

              <span
                className={`rounded px-1.5 py-0.5 text-[10px] ${
                  selected
                    ? 'bg-white/20'
                    : 'bg-slate-200 dark:bg-navy-700'
                }`}
              >
                {filterCounts[filter.id]}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mb-4 flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          Latest First
        </span>

        <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
          {filteredBalls.length} deliveries
        </span>
      </div>

      {/* Empty state */}
      {filteredBalls.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 px-4 py-12 text-center dark:border-slate-700">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/10">
            <MessageSquareText className="h-6 w-6 text-emerald-500" />
          </div>

          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            {ordered.length === 0
              ? 'Waiting for deliveries'
              : 'No matching deliveries'}
          </h3>

          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            {ordered.length === 0
              ? 'New commentary will appear automatically.'
              : 'No deliveries match the selected filter yet.'}
          </p>

          {activeFilter !== 'all' && (
            <button
              type="button"
              onClick={() => setActiveFilter('all')}
              className="mt-4 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              View All Deliveries
            </button>
          )}
        </div>
      ) : (
        <ul className="max-h-[600px] space-y-3 overflow-y-auto pr-2">
          {filteredBalls.map((ball, index) => {
            const badge = getBallBadge(ball);

            const styles =
              DELIVERY_STYLES[badge.variant] ||
              DELIVERY_STYLES.neutral;

            const title = getDeliveryTitle(ball, badge);

            const previousBall = filteredBalls[index - 1];

            const isLatest =
              latestBall &&
              getBallKey(ball) === getBallKey(latestBall);

            const hasAI =
              typeof ball.aiCommentary === 'string' &&
              ball.aiCommentary.trim().length > 0;

            const commentary = hasAI
              ? ball.aiCommentary
              : ball.commentary || 'Delivery recorded.';

            const showCycleDivider =
              previousBall &&
              previousBall.matchCycle !== ball.matchCycle;

            const showInningsDivider =
              previousBall &&
              !showCycleDivider &&
              previousBall.innings !== ball.innings;

            const showOverDivider =
              previousBall &&
              !showCycleDivider &&
              !showInningsDivider &&
              previousBall.over !== ball.over;

            return (
              <li key={getBallKey(ball)} className="space-y-3">

                {showCycleDivider && (
                  <div className="flex items-center gap-2 py-2">
                    <span className="h-px flex-1 bg-emerald-500/30" />

                    <span className="flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[10px] font-bold uppercase text-emerald-600 dark:text-emerald-400">
                      <RotateCw className="h-3 w-3" />
                      Match Cycle #{ball.matchCycle}
                    </span>

                    <span className="h-px flex-1 bg-emerald-500/30" />
                  </div>
                )}

                {showInningsDivider && (
                  <div className="flex items-center gap-2 py-2">
                    <span className="h-px flex-1 bg-sky-500/30" />

                    <span className="rounded-full bg-sky-500/10 px-3 py-1 text-[10px] font-bold uppercase text-sky-600 dark:text-sky-400">
                      Innings {ball.innings}
                    </span>

                    <span className="h-px flex-1 bg-sky-500/30" />
                  </div>
                )}

                {showOverDivider && (
                  <div className="flex items-center gap-2 py-1">
                    <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />

                    <span className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">
                      Over {Number(ball.over) + 1}
                    </span>

                    <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                  </div>
                )}

                <div className="flex items-stretch gap-3">

                  {/* Timeline */}
                  <div className="flex w-11 shrink-0 flex-col items-center">
                    <span className="mb-2 font-mono text-xs font-bold text-slate-500 dark:text-slate-400">
                      {ball.over}.{ball.ball}
                    </span>

                    <div
                      className={`flex h-10 min-w-[2.5rem] items-center justify-center rounded-full px-1.5 font-mono text-sm font-extrabold shadow-sm ${styles.badge}`}
                    >
                      {badge.text}
                    </div>

                    {index < filteredBalls.length - 1 && (
                      <div className="mt-2 min-h-[16px] w-px flex-1 bg-slate-200 dark:bg-slate-800" />
                    )}
                  </div>

                  {/* Commentary card */}
                  <article
                    className={`relative min-w-0 flex-1 overflow-hidden rounded-xl border p-3.5 transition-colors hover:border-emerald-500/40 sm:p-4 ${styles.card} ${
                      isLatest ? 'motion-safe:animate-fade-in-up' : ''
                    }`}
                  >
                    <div
                      className={`absolute inset-y-0 left-0 w-1 ${styles.line}`}
                    />

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className={`text-sm font-extrabold ${styles.text}`}>
                          {title}
                        </h3>

                        {isLatest && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[9px] font-bold uppercase text-emerald-600 dark:text-emerald-400">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 motion-safe:animate-pulse" />
                            Latest
                          </span>
                        )}
                      </div>

                      <span className="rounded-lg border border-slate-200 bg-white/70 px-2.5 py-1 font-mono text-xs font-bold text-slate-800 dark:border-slate-700 dark:bg-navy-800 dark:text-white">
                        {ball.totalRuns ?? '—'}/{ball.totalWickets ?? '—'}
                      </span>
                    </div>

                    {/* AI or standard commentary */}
                    <p className="mt-2 break-words text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                      {commentary}
                    </p>

                    {/* Show AI label only for generated commentary */}
                    {hasAI && (
                      <div className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-violet-500/10 px-2 py-1 text-[10px] font-semibold text-violet-600 dark:text-violet-400">
                        <Sparkles className="h-3 w-3" />
                        AI Commentary
                      </div>
                    )}

                    <div className="mt-3 flex flex-wrap items-center gap-2 text-[10px] font-medium text-slate-500 dark:text-slate-400">
                      <span className="rounded-md bg-slate-200/70 px-2 py-1 dark:bg-navy-800">
                        Innings {ball.innings ?? 1}
                      </span>

                      {ball.matchCycle !== undefined && (
                        <span>Cycle #{ball.matchCycle}</span>
                      )}

                      {badge.legal === false && (
                        <span className="rounded-md bg-amber-500/15 px-2 py-1 font-semibold text-amber-700 dark:text-amber-300">
                          Extra Delivery
                        </span>
                      )}

                      <span className="ml-auto font-mono">
                        #{ball.seq}
                      </span>
                    </div>
                  </article>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <div className="mt-4 flex items-center justify-center gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
        <Activity className="h-3.5 w-3.5 text-emerald-500" />

        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          Commentary updates automatically with new deliveries
        </p>
      </div>
    </section>
  );
}