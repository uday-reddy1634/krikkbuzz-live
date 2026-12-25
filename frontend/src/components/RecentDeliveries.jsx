import { Activity, Clock } from 'lucide-react';

import {
  getBallBadge,
  getBallKey,
} from '../utils/formatters';

const BADGE_STYLES = {
  wicket:
    'bg-rose-600 text-white border-rose-500',

  six:
    'bg-amber-400 text-slate-950 border-amber-500',

  four:
    'bg-emerald-600 text-white border-emerald-500',

  extra:
    'bg-orange-500 text-white border-orange-400',

  dot:
    'bg-slate-200 text-slate-600 border-slate-300 dark:bg-navy-900 dark:text-slate-400 dark:border-slate-700',

  run:
    'bg-sky-100 text-sky-700 border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30',

  neutral:
    'bg-slate-100 text-slate-700 border-slate-300 dark:bg-navy-900 dark:text-slate-300 dark:border-slate-700',
};

const LEGEND = [
  { label: 'Four', color: 'bg-emerald-600' },
  { label: 'Six', color: 'bg-amber-400' },
  { label: 'Wicket', color: 'bg-rose-600' },
  { label: 'Extra', color: 'bg-orange-500' },
  { label: 'Runs', color: 'bg-sky-500' },
  { label: 'Dot', color: 'bg-slate-400' },
];

export default function RecentDeliveries({
  balls = [],
  limit = 12,
}) {
  const safeLimit =
    Number.isInteger(limit) && limit > 0
      ? limit
      : 12;

  const latestBall = balls[balls.length - 1];

  // Only display the current match cycle and innings
  const currentInningsBalls = latestBall
    ? balls.filter(
        (ball) =>
          ball.matchCycle === latestBall.matchCycle &&
          ball.innings === latestBall.innings
      )
    : [];

  const recent = currentInningsBalls.slice(-safeLimit);

  // Statistics for displayed deliveries
  const totalRuns = recent.reduce(
    (sum, ball) => sum + (Number(ball.runs) || 0),
    0
  );

  const boundaries = recent.filter((ball) => {
    const badge = getBallBadge(ball);

    return (
      badge.variant === 'four' ||
      badge.variant === 'six'
    );
  }).length;

  const wickets = recent.filter(
    (ball) => Boolean(ball.wicket)
  ).length;

  const legalBalls = recent.filter(
    (ball) => getBallBadge(ball).legal
  ).length;

  const latest = recent[recent.length - 1];

  const latestBadge = latest
    ? getBallBadge(latest)
    : null;

  // Group displayed deliveries by over
  const groups = [];

  recent.forEach((ball) => {
    const previousGroup = groups[groups.length - 1];

    if (previousGroup?.over === ball.over) {
      previousGroup.balls.push(ball);
    } else {
      groups.push({
        over: ball.over,
        balls: [ball],
      });
    }
  });

  return (
    <section
      aria-label="Recent deliveries"
      className="card relative overflow-hidden p-3 sm:p-4"
    >
      {/* Top accent */}
      <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-emerald-500 to-teal-400" />

      {/* Header */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-emerald-500" />

          <h2 className="text-sm font-extrabold text-slate-900 dark:text-white sm:text-base">
            Recent Deliveries
          </h2>
        </div>

        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
          Last {recent.length} deliveries
        </span>
      </div>

      {recent.length === 0 ? (
        <div className="flex flex-col items-center py-5 text-center">

          <Clock className="mb-2 h-6 w-6 text-emerald-500" />

          <p className="text-xs text-slate-500 dark:text-slate-400">
            Waiting for deliveries...
          </p>

        </div>
      ) : (
        <>
          {/* Compact statistics */}
          <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg bg-slate-100 px-3 py-2 text-xs dark:bg-navy-900/60">

            <span className="text-slate-500 dark:text-slate-400">
              Runs:{' '}

              <strong className="text-emerald-600 dark:text-emerald-400">
                {totalRuns}
              </strong>
            </span>

            <span className="text-slate-500 dark:text-slate-400">
              Boundaries:{' '}

              <strong className="text-amber-600 dark:text-amber-400">
                {boundaries}
              </strong>
            </span>

            <span className="text-slate-500 dark:text-slate-400">
              Wickets:{' '}

              <strong className="text-rose-600 dark:text-rose-400">
                {wickets}
              </strong>
            </span>

            <span className="text-slate-500 dark:text-slate-400">
              Legal balls:{' '}

              <strong className="text-slate-800 dark:text-white">
                {legalBalls}
              </strong>
            </span>

          </div>

          {/* Over-wise delivery balls */}
          <div className="flex flex-wrap items-start gap-x-4 gap-y-3">

            {groups.map((group) => (
              <div
                key={group.over}
                className="min-w-0 max-w-full"
              >
                <p className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Over {Number(group.over) + 1}
                </p>

                <div className="flex flex-wrap items-center gap-2">

                  {group.balls.map((ball) => {
                    const badge = getBallBadge(ball);

                    const isLatest =
                      getBallKey(ball) === getBallKey(latest);

                    const style =
                      BADGE_STYLES[badge.variant] ||
                      BADGE_STYLES.neutral;

                    const label =
                      `Over ${ball.over}.${ball.ball}: ${badge.text}` +
                      (!badge.legal
                        ? ' (illegal delivery)'
                        : '');

                    return (
                      <div
                        key={getBallKey(ball)}
                        title={label}
                        className="flex flex-col items-center gap-1"
                      >
                        <span
                          aria-label={label}
                          className={`
                            flex h-8 min-w-[2rem]
                            items-center justify-center
                            rounded-full border px-1.5
                            font-mono text-xs font-extrabold
                            sm:h-9 sm:min-w-[2.25rem]
                            ${style}
                            ${
                              isLatest
                                ? 'ring-2 ring-emerald-500 ring-offset-2 ring-offset-white motion-safe:animate-pop-in dark:ring-offset-navy-800'
                                : ''
                            }
                          `}
                        >
                          {badge.text}
                        </span>

                        <span className="font-mono text-[9px] text-slate-500 dark:text-slate-400">
                          {ball.over}.{ball.ball}
                        </span>

                      </div>
                    );
                  })}

                </div>
              </div>
            ))}

          </div>

          {/* Compact latest delivery */}
          {latest && latestBadge && (
            <div
              key={getBallKey(latest)}
              className="mt-3 flex items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-800 dark:bg-navy-900/60"
            >
              <span
                className={`
                  flex h-8 min-w-[2rem] shrink-0
                  items-center justify-center rounded-lg
                  border px-1 font-mono text-sm font-bold
                  ${
                    BADGE_STYLES[latestBadge.variant] ||
                    BADGE_STYLES.neutral
                  }
                `}
              >
                {latestBadge.text}
              </span>

              <div className="min-w-0 flex-1">

                <p className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                  Latest delivery · {latest.over}.{latest.ball}
                </p>

                <p className="mt-0.5 break-words text-xs font-medium text-slate-800 dark:text-slate-200">
                  {latest.commentary || 'Delivery recorded.'}
                </p>

              </div>

              <span className="shrink-0 font-mono text-sm font-extrabold text-slate-900 dark:text-white">
                {latest.totalRuns ?? '—'}/
                {latest.totalWickets ?? '—'}
              </span>

            </div>
          )}

          {/* Compact legend */}
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-slate-200 pt-2 dark:border-slate-800">

            {LEGEND.map((item) => (
              <span
                key={item.label}
                className="inline-flex items-center gap-1 text-[10px] text-slate-500 dark:text-slate-400"
              >
                <span
                  className={`h-2 w-2 rounded-full ${item.color}`}
                />

                {item.label}

              </span>
            ))}

          </div>
        </>
      )}
    </section>
  );
}