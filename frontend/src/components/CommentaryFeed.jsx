import { useState, useRef } from 'react';

import {
  MessageSquareText,
  Activity,
  Zap,
  Target,
  AlertCircle,
  ArrowUp,
} from 'lucide-react';

import {
  getBallBadge,
  getBallKey,
} from '../utils/formatters';

const DELIVERY_STYLES = {
  wicket: {
    title: 'WICKET!',
    badge: 'bg-rose-600 text-white',
    text: 'text-rose-600 dark:text-rose-400',
    row: 'bg-rose-500/5',
  },

  six: {
    title: 'SIX!',
    badge: 'bg-amber-400 text-slate-950',
    text: 'text-amber-700 dark:text-amber-400',
    row: 'bg-amber-500/5',
  },

  four: {
    title: 'FOUR!',
    badge: 'bg-emerald-600 text-white',
    text: 'text-emerald-600 dark:text-emerald-400',
    row: 'bg-emerald-500/5',
  },

  extra: {
    title: 'EXTRA',
    badge: 'bg-orange-500 text-white',
    text: 'text-orange-600 dark:text-orange-400',
    row: 'bg-orange-500/5',
  },

  dot: {
    title: 'Dot Ball',
    badge:
      'bg-slate-200 text-slate-600 dark:bg-navy-700 dark:text-slate-300',
    text: 'text-slate-500 dark:text-slate-400',
    row: '',
  },

  run: {
    title: 'Runs Scored',
    badge:
      'bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300',
    text: 'text-sky-600 dark:text-sky-400',
    row: '',
  },

  neutral: {
    title: 'Delivery',
    badge:
      'bg-slate-200 text-slate-700 dark:bg-navy-700 dark:text-slate-300',
    text: 'text-slate-600 dark:text-slate-400',
    row: '',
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

// Filter deliveries
function matchesFilter(ball, filter) {
  const badge = getBallBadge(ball);

  if (filter === 'boundaries') {
    return (
      badge.variant === 'four' ||
      badge.variant === 'six'
    );
  }

  if (filter === 'wickets') {
    return Boolean(ball.wicket);
  }

  if (filter === 'extras') {
    const extra = String(ball.extra || '')
      .trim()
      .toLowerCase();

    return (
      !badge.legal ||
      Boolean(extra && extra !== 'none')
    );
  }

  return true;
}

// Delivery titles
function getDeliveryTitle(ball, badge) {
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
      extra === 'noball' ||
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
}

export default function CommentaryFeed({
  balls = [],
}) {
  const [activeFilter, setActiveFilter] =
    useState('all');

  const listRef = useRef(null);

  // Newest delivery first
  const ordered = [...balls].reverse();

  const latestBall = ordered[0];

  // Filter counts
  const filterCounts = {
    all: ordered.length,

    boundaries: ordered.filter((ball) =>
      matchesFilter(ball, 'boundaries')
    ).length,

    wickets: ordered.filter((ball) =>
      matchesFilter(ball, 'wickets')
    ).length,

    extras: ordered.filter((ball) =>
      matchesFilter(ball, 'extras')
    ).length,
  };

  const filteredBalls = ordered.filter((ball) =>
    matchesFilter(ball, activeFilter)
  );

  const scrollToLatest = () => {
    if (!listRef.current) return;

    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    listRef.current.scrollTo({
      top: 0,
      behavior: reduceMotion ? 'auto' : 'smooth',
    });
  };

  const changeFilter = (filter) => {
    setActiveFilter(filter);

    if (listRef.current) {
      listRef.current.scrollTop = 0;
    }
  };

  return (
    <section
      aria-label="Ball-by-ball commentary"
      className="card relative overflow-hidden p-3 sm:p-4"
    >
      {/* Top gradient accent */}
      <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-emerald-500 to-teal-400" />

      {/* Header */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">

        <div className="flex items-center gap-2">

          <MessageSquareText className="h-4 w-4 text-emerald-500" />

          <h2 className="text-sm font-extrabold text-slate-900 dark:text-white sm:text-base">
            Ball-by-Ball Commentary
          </h2>

        </div>

        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
          {ordered.length} deliveries
        </span>

      </div>

      {/* Compact filters */}
      <div className="mb-3 flex flex-wrap items-center gap-1.5">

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
                changeFilter(filter.id)
              }
              className={`
                inline-flex items-center gap-1
                rounded-lg border px-2.5 py-1.5
                text-[11px] font-semibold
                transition-colors
                ${
                  selected
                    ? 'border-emerald-500 bg-emerald-600 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-emerald-500/40 dark:border-slate-700 dark:bg-navy-900 dark:text-slate-400'
                }
              `}
            >
              <Icon className="h-3 w-3" />

              {filter.label}

              <span
                className={`rounded px-1 py-0.5 font-mono text-[9px] ${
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

      {/* Feed controls */}
      <div className="mb-2 flex items-center justify-between gap-2 border-b border-slate-200 pb-2 dark:border-slate-800">

        <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          Latest first · {filteredBalls.length}
        </span>

        {filteredBalls.length > 0 && (
          <button
            type="button"
            onClick={scrollToLatest}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 hover:underline dark:text-emerald-400"
          >
            <ArrowUp className="h-3 w-3" />

            Latest Ball
          </button>
        )}

      </div>

      {/* Empty state */}
      {filteredBalls.length === 0 ? (

        <div className="flex flex-col items-center justify-center py-8 text-center">

          <MessageSquareText className="mb-2 h-7 w-7 text-emerald-500" />

          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            {ordered.length === 0
              ? 'Waiting for deliveries'
              : 'No matching deliveries'}
          </h3>

          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {ordered.length === 0
              ? 'New commentary will appear automatically.'
              : 'No deliveries match this filter.'}
          </p>

          {activeFilter !== 'all' && (
            <button
              type="button"
              onClick={() => changeFilter('all')}
              className="mt-3 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
            >
              View All
            </button>
          )}

        </div>

      ) : (

        <ul
          ref={listRef}
          className="max-h-[460px] overflow-y-auto overscroll-contain pr-1"
        >

          {filteredBalls.map((ball, index) => {
            const badge = getBallBadge(ball);

            const styles =
              DELIVERY_STYLES[badge.variant] ||
              DELIVERY_STYLES.neutral;

            const title = getDeliveryTitle(
              ball,
              badge
            );

            const previous =
              filteredBalls[index - 1];

            const isLatest =
              latestBall &&
              getBallKey(ball) ===
                getBallKey(latestBall);

            const newCycle =
              Boolean(previous) &&
              previous.matchCycle !== ball.matchCycle;

            const newInnings =
              Boolean(previous) &&
              previous.innings !== ball.innings;

            const newOver =
              !previous ||
              newCycle ||
              newInnings ||
              previous.over !== ball.over;

            return (
              <li key={getBallKey(ball)}>

                {/* Over and innings divider */}
                {newOver && (
                  <div className="my-2 flex flex-wrap items-center justify-between gap-1 rounded-md bg-slate-100 px-2.5 py-1.5 dark:bg-navy-900">

                    <span className="text-[10px] font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                      Over {Number(ball.over) + 1}
                    </span>

                    <span className="text-[9px] font-medium text-slate-500 dark:text-slate-400">
                      Innings {ball.innings ?? 1}

                      {ball.matchCycle !== undefined &&
                        ` · Cycle ${ball.matchCycle}`}
                    </span>

                  </div>
                )}

                {/* Compact commentary row */}
                <article
                  className={`
                    flex items-start gap-2.5
                    border-b border-slate-200/70
                    px-2 py-2.5
                    dark:border-slate-800
                    ${styles.row}
                  `}
                >

                  {/* Ball number and badge */}
                  <div className="flex w-10 shrink-0 flex-col items-center gap-1">

                    <span className="font-mono text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                      {ball.over}.{ball.ball}
                    </span>

                    <span
                      className={`
                        flex h-8 min-w-[2rem]
                        items-center justify-center
                        rounded-full px-1
                        font-mono text-xs font-extrabold
                        ${styles.badge}
                        ${
                          isLatest
                            ? 'ring-2 ring-emerald-500 ring-offset-1 ring-offset-white dark:ring-offset-navy-800'
                            : ''
                        }
                      `}
                    >
                      {badge.text}
                    </span>

                  </div>

                  {/* Commentary content */}
                  <div className="min-w-0 flex-1">

                    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">

                      <div className="flex flex-wrap items-center gap-1.5">

                        <h3 className={`text-xs font-extrabold ${styles.text}`}>
                          {title}
                        </h3>

                        {isLatest && (
                          <span className="rounded bg-emerald-500/10 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-600 dark:text-emerald-400">
                            Latest
                          </span>
                        )}

                      </div>

                      <span className="font-mono text-xs font-extrabold text-slate-800 dark:text-white">
                        {ball.totalRuns ?? '—'}/
                        {ball.totalWickets ?? '—'}
                      </span>

                    </div>

                    {/* Actual commentary */}
                    <p className="mt-1 break-words text-xs leading-relaxed text-slate-700 dark:text-slate-200 sm:text-sm">
                      {ball.commentary ||
                        'Delivery recorded.'}
                    </p>

                    {/* Sequence and legality */}
                    <div className="mt-1 flex flex-wrap items-center justify-between gap-1">

                      {!badge.legal ? (
                        <span className="text-[9px] font-semibold text-orange-600 dark:text-orange-400">
                          Illegal delivery · Extra
                        </span>
                      ) : (
                        <span />
                      )}

                      <span className="font-mono text-[9px] text-slate-400 dark:text-slate-500">
                        #{ball.seq}
                      </span>

                    </div>

                  </div>

                </article>

              </li>
            );
          })}

        </ul>

      )}
    </section>
  );
}