import { useState } from 'react';

import {
  MessageSquareText,
  RotateCw,
  Radio,
  Activity,
  Zap,
  Target,
  AlertCircle,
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
  {
    id: 'all',
    label: 'All',
    icon: Activity,
  },
  {
    id: 'boundaries',
    label: 'Boundaries',
    icon: Zap,
  },
  {
    id: 'wickets',
    label: 'Wickets',
    icon: Target,
  },
  {
    id: 'extras',
    label: 'Extras',
    icon: AlertCircle,
  },
];

const matchesFilter = (ball, filter) => {
  const badge = getBallBadge(ball);

  if (filter === 'boundaries') {
    return (
      badge.variant === 'four' ||
      badge.variant === 'six'
    );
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
    if (extra === 'wide' || extra === 'wd') {
      return 'WIDE BALL';
    }

    if (
      extra === 'no-ball' ||
      extra === 'no ball' ||
      extra === 'nb'
    ) {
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

  return (
    DELIVERY_STYLES[badge.variant]?.title ||
    'Delivery'
  );
};

export default function CommentaryFeed({
  balls = [],
}) {
  const [activeFilter, setActiveFilter] =
    useState('all');

  // Display newest delivery first
  const ordered = [...balls].reverse();

  const latestBall = ordered[0];

  // Filter deliveries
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
      {/* Top gradient accent */}
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-500 via-teal-400 to-sky-500" />

      {/* Commentary header */}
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

      {/* Commentary statistics */}
      <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center dark:border-slate-800 dark:bg-navy-900">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Deliveries
          </p>

          <p className="mt-1 font-mono text-xl font-bold text-slate-900 dark:text-white">
            {ordered.length}
          </p>
        </div>

        <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3 text-center">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            Boundaries
          </p>

          <p className="mt-1 font-mono text-xl font-bold text-emerald-600 dark:text-emerald-400">
            {boundaryCount}
          </p>
        </div>

        <div className="rounded-xl border border-rose-500/20 bg-rose-500/5 p-3 text-center">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-rose-600 dark:text-rose-400">
            Wickets
          </p>

          <p className="mt-1 font-mono text-xl font-bold text-rose-600 dark:text-rose-400">
            {wicketCount}
          </p>
        </div>

        <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-center">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
            Extras
          </p>

          <p className="mt-1 font-mono text-xl font-bold text-amber-600 dark:text-amber-400">
            {extraCount}
          </p>
        </div>
      </div>

      {/* Filter buttons */}
      <div className="mb-4 flex flex-wrap gap-2 border-b border-slate-200 pb-4 dark:border-slate-800">
        {FILTERS.map((filter) => {
          const Icon = filter.icon;

          const selected =
            activeFilter === filter.id;

          return (
            <button
              key={filter.id}
              type="button"
              aria-pressed={selected}
              onClick={() =>
                setActiveFilter(filter.id)
              }
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                selected
                  ? 'border-emerald-500 bg-emerald-600 text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-emerald-500/40 hover:text-emerald-600 dark:border-slate-700 dark:bg-navy-900 dark:text-slate-400 dark:hover:text-emerald-400'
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

      {/* Feed information */}
      <div className="mb-4 flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          Latest First
        </span>

        <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
          {filteredBalls.length}{' '}
          {filteredBalls.length === 1
            ? 'delivery'
            : 'deliveries'}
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

          <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            {ordered.length === 0
              ? 'New ball-by-ball commentary will appear here automatically.'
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

            const title = getDeliveryTitle(
              ball,
              badge
            );

            const prevBall =
              filteredBalls[index - 1];

            const isLatest =
              latestBall &&
              getBallKey(ball) ===
                getBallKey(latestBall);

            const showCycleDivider =
              prevBall &&
              prevBall.matchCycle !== undefined &&
              ball.matchCycle !== undefined &&
              prevBall.matchCycle !== ball.matchCycle;

            const showInningsDivider =
              prevBall &&
              !showCycleDivider &&
              prevBall.innings !== undefined &&
              ball.innings !== undefined &&
              prevBall.innings !== ball.innings;

            const showOverDivider =
              prevBall &&
              !showCycleDivider &&
              !showInningsDivider &&
              prevBall.over !== undefined &&
              ball.over !== undefined &&
              prevBall.over !== ball.over;

            return (
              <li
                key={getBallKey(ball)}
                className="space-y-3"
              >
                {/* Match cycle divider */}
                {showCycleDivider && (
                  <div className="flex items-center gap-2 py-2">
                    <span className="h-px flex-1 bg-emerald-500/30" />

                    <span className="flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                      <RotateCw className="h-3 w-3" />

                      Match Cycle #{ball.matchCycle}
                    </span>

                    <span className="h-px flex-1 bg-emerald-500/30" />
                  </div>
                )}

                {/* Innings divider */}
                {showInningsDivider && (
                  <div className="flex items-center gap-2 py-2">
                    <span className="h-px flex-1 bg-sky-500/30" />

                    <span className="rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">
                      Innings {ball.innings}
                    </span>

                    <span className="h-px flex-1 bg-sky-500/30" />
                  </div>
                )}

                {/* Over divider */}
                {showOverDivider && (
                  <div className="flex items-center gap-2 py-1">
                    <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />

                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Over {Number(ball.over) + 1}
                    </span>

                    <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                  </div>
                )}

                {/* Timeline delivery */}
                <div className="flex items-stretch gap-3">
                  <div className="flex w-11 shrink-0 flex-col items-center">
                    <span className="mb-2 font-mono text-xs font-bold text-slate-500 dark:text-slate-400">
                      {ball.over}.{ball.ball}
                    </span>

                    <div
                      className={`flex h-10 min-w-[2.5rem] items-center justify-center rounded-full px-1.5 font-mono text-sm font-extrabold shadow-sm ${styles.badge}`}
                    >
                      {badge.text}
                    </div>

                    {index <
                      filteredBalls.length - 1 && (
                      <div className="mt-2 min-h-[16px] w-px flex-1 bg-slate-200 dark:bg-slate-800" />
                    )}
                  </div>

                  {/* Commentary card */}
                  <article
                    className={`relative min-w-0 flex-1 overflow-hidden rounded-xl border p-3.5 transition-colors hover:border-emerald-500/40 sm:p-4 ${styles.card} ${
                      isLatest
                        ? 'motion-safe:animate-fade-in-up'
                        : ''
                    }`}
                  >
                    <div
                      className={`absolute inset-y-0 left-0 w-1 ${styles.line}`}
                    />

                    {/* Delivery title and score */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3
                          className={`text-sm font-extrabold ${styles.text}`}
                        >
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
                        {ball.totalRuns ?? '—'}/
                        {ball.totalWickets ?? '—'}
                      </span>
                    </div>

                    {/* Actual commentary */}
                    <p className="mt-2 break-words text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                      {ball.commentary ||
                        'Delivery recorded.'}
                    </p>

                    {/* Delivery information */}
                    <div className="mt-3 flex flex-wrap items-center gap-2 text-[10px] font-medium text-slate-500 dark:text-slate-400">
                      <span className="rounded-md bg-slate-200/70 px-2 py-1 dark:bg-navy-800">
                        Innings {ball.innings ?? 1}
                      </span>

                      {ball.matchCycle !== undefined && (
                        <span>
                          Cycle #{ball.matchCycle}
                        </span>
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

      {/* Footer */}
      <div className="mt-4 flex items-center justify-center gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
        <Activity className="h-3.5 w-3.5 text-emerald-500" />

        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          Commentary updates automatically with new deliveries
        </p>
      </div>
    </section>
  );
}