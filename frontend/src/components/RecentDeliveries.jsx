import {
  Activity,
  Zap,
  Target,
  TrendingUp,
  Clock,
  Sparkles,
  FileText,
  CheckCircle2,
} from 'lucide-react';

import {
  getBallBadge,
  getBallKey,
} from '../utils/formatters';

const DELIVERY_STYLES = {
  wicket: {
    badge: 'bg-rose-600 text-white border-rose-500',
    text: 'text-rose-600 dark:text-rose-400',
    card: 'border-rose-500/30 bg-rose-500/5',
    title: 'WICKET!',
  },

  six: {
    badge: 'bg-violet-600 text-white border-violet-500',
    text: 'text-violet-600 dark:text-violet-400',
    card: 'border-violet-500/30 bg-violet-500/5',
    title: 'SIX!',
  },

  four: {
    badge: 'bg-emerald-600 text-white border-emerald-500',
    text: 'text-emerald-600 dark:text-emerald-400',
    card: 'border-emerald-500/30 bg-emerald-500/5',
    title: 'FOUR!',
  },

  extra: {
    badge: 'bg-amber-500 text-white border-amber-400',
    text: 'text-amber-600 dark:text-amber-400',
    card: 'border-amber-500/30 bg-amber-500/5',
    title: 'Extra Delivery',
  },

  dot: {
    badge:
      'bg-slate-200 text-slate-600 border-slate-300 dark:bg-navy-900 dark:text-slate-400 dark:border-slate-700',
    text: 'text-slate-500 dark:text-slate-400',
    card:
      'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-navy-900/60',
    title: 'Dot Ball',
  },

  run: {
    badge:
      'bg-sky-100 text-sky-700 border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30',
    text: 'text-sky-600 dark:text-sky-400',
    card:
      'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-navy-900/60',
    title: 'Runs Scored',
  },

  neutral: {
    badge:
      'bg-slate-100 text-slate-700 border-slate-300 dark:bg-navy-900 dark:text-slate-300 dark:border-slate-700',
    text: 'text-slate-600 dark:text-slate-400',
    card:
      'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-navy-900/60',
    title: 'Delivery',
  },
};

const LEGEND = [
  { label: 'Four', color: 'bg-emerald-500' },
  { label: 'Six', color: 'bg-violet-500' },
  { label: 'Wicket', color: 'bg-rose-600' },
  { label: 'Extra', color: 'bg-amber-500' },
  { label: 'Runs', color: 'bg-sky-500' },
  { label: 'Dot', color: 'bg-slate-400' },
];

function StatCard({ label, value, icon: Icon, color }) {
  return (
    <div className="min-w-0 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-navy-900/60">
      <div className="flex items-center gap-1.5">
        <Icon className={`h-3.5 w-3.5 shrink-0 ${color}`} />

        <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          {label}
        </span>
      </div>

      <p className={`mt-2 font-mono text-2xl font-extrabold ${color}`}>
        {value}
      </p>
    </div>
  );
}

const getDeliveryTitle = (ball, badge) => {
  const extra = String(ball.extra || '')
    .trim()
    .toLowerCase();

  if (badge.variant === 'extra') {
    if (['wide', 'wd'].includes(extra)) {
      return 'Wide Ball';
    }

    if (['no-ball', 'no ball', 'nb'].includes(extra)) {
      return 'No Ball';
    }

    return 'Extra Delivery';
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

// Display the latest completed innings summary
function InningsSummary({ summary }) {
  if (
    !summary ||
    !Array.isArray(summary.highlights) ||
    summary.highlights.length !== 3
  ) {
    return null;
  }

  const Icon = summary.aiGenerated
    ? Sparkles
    : FileText;

  return (
    <section
      aria-label="Completed innings summary"
      className="relative mt-5 overflow-hidden rounded-2xl border border-violet-500/25 bg-violet-500/5 p-4"
    >
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-violet-500 via-indigo-500 to-sky-500" />

      <div className="mb-4 flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-500/15">
          <Icon className="h-5 w-5 text-violet-600 dark:text-violet-400" />
        </div>

        <div>
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
            {summary.aiGenerated
              ? 'AI Innings Summary'
              : 'Innings Summary'}
          </h3>

          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {summary.battingTeam} · Innings {summary.innings}
            {' · '}Cycle #{summary.matchCycle}
          </p>
        </div>
      </div>

      <ul className="space-y-3">
        {summary.highlights.map((highlight, index) => (
          <li
            key={index}
            className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-700 dark:text-slate-200"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />

            <span>{highlight}</span>
          </li>
        ))}
      </ul>

      <div className="mt-4 border-t border-violet-500/15 pt-3 text-[10px] font-medium text-slate-500 dark:text-slate-400">
        Based on recorded match statistics
      </div>
    </section>
  );
}

export default function RecentDeliveries({
  balls = [],
  limit = 12,
}) {
  const safeLimit =
    Number.isInteger(limit) && limit > 0
      ? limit
      : 12;

  const latestBall = balls[balls.length - 1];

  const currentInningsBalls = latestBall
    ? balls.filter(
        (ball) =>
          ball.matchCycle === latestBall.matchCycle &&
          ball.innings === latestBall.innings
      )
    : [];

  const recent = currentInningsBalls.slice(-safeLimit);

  const totalRuns = recent.reduce(
    (sum, ball) => sum + (Number(ball.runs) || 0),
    0
  );

  const boundaries = recent.filter((ball) =>
    ['four', 'six'].includes(getBallBadge(ball).variant)
  ).length;

  const wickets = recent.filter(
    (ball) => getBallBadge(ball).variant === 'wicket'
  ).length;

  const legalBalls = recent.filter(
    (ball) => getBallBadge(ball).legal
  ).length;

  const latest = recent[recent.length - 1];

  const latestBadge = latest
    ? getBallBadge(latest)
    : null;

  const latestStyle = latestBadge
    ? DELIVERY_STYLES[latestBadge.variant] ||
      DELIVERY_STYLES.neutral
    : DELIVERY_STYLES.neutral;

  const hasAI =
    typeof latest?.aiCommentary === 'string' &&
    latest.aiCommentary.trim().length > 0;

  const commentary = hasAI
    ? latest.aiCommentary
    : latest?.commentary || 'Delivery recorded.';

  // Find most recent summary, avoiding duplicate summaries
  const latestSummary = balls.reduce((current, ball) => {
    const summary = ball.inningsSummary;

    if (
      !summary ||
      !Number.isSafeInteger(summary.sourceSeq) ||
      !Array.isArray(summary.highlights) ||
      summary.highlights.length !== 3
    ) {
      return current;
    }

    if (!current || summary.sourceSeq > current.sourceSeq) {
      return summary;
    }

    return current;
  }, null);

  return (
    <section
      aria-label="Recent deliveries"
      className="card relative overflow-hidden p-4 sm:p-5"
    >
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-500 via-teal-400 to-sky-500" />

      {/* Header */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/10">
            <Activity className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
          </div>

          <div>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white sm:text-lg">
              Recent Deliveries
            </h2>

            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Last {safeLimit} deliveries
              {latest && ` · Innings ${latest.innings ?? 1}`}
            </p>
          </div>
        </div>

        <span className="rounded-full border border-slate-200 bg-slate-100 px-3 py-1.5 font-mono text-[11px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-navy-900 dark:text-slate-400">
          {recent.length}/{safeLimit}
        </span>
      </div>

      {recent.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 py-10 text-center dark:border-slate-700">
          <Clock className="mb-3 h-8 w-8 text-emerald-500" />

          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            Waiting for deliveries
          </p>

          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            New deliveries will appear automatically.
          </p>
        </div>
      ) : (
        <>
          {/* Statistics */}
          <div className="mb-5 grid grid-cols-3 gap-2 sm:gap-3">
            <StatCard
              label="Runs"
              value={totalRuns}
              icon={TrendingUp}
              color="text-emerald-600 dark:text-emerald-400"
            />

            <StatCard
              label="Boundaries"
              value={boundaries}
              icon={Zap}
              color="text-violet-600 dark:text-violet-400"
            />

            <StatCard
              label="Wickets"
              value={wickets}
              icon={Target}
              color="text-rose-600 dark:text-rose-400"
            />
          </div>

          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Oldest → Latest
            </span>

            <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
              {legalBalls} legal balls
            </span>
          </div>

          {/* Recent ball badges */}
          <div className="flex flex-wrap items-start gap-x-2 gap-y-3 sm:gap-x-3">
            {recent.map((ball, index) => {
              const badge = getBallBadge(ball);

              const styles =
                DELIVERY_STYLES[badge.variant] ||
                DELIVERY_STYLES.neutral;

              const isLatest = index === recent.length - 1;

              const previousBall = recent[index - 1];

              const newOver =
                previousBall &&
                previousBall.over !== ball.over;

              const label =
                `Over ${ball.over}.${ball.ball}: ${badge.text}` +
                (badge.legal === false
                  ? ' (illegal delivery)'
                  : '');

              return (
                <div
                  key={getBallKey(ball)}
                  className="flex items-start gap-2"
                >
                  {newOver && (
                    <div className="mt-1 h-10 w-px bg-slate-300 dark:bg-slate-700" />
                  )}

                  <div
                    title={label}
                    aria-label={label}
                    className="flex flex-col items-center gap-1.5"
                  >
                    <span
                      className={`flex h-10 min-w-[2.5rem] items-center justify-center rounded-full border px-1.5 font-mono text-xs font-extrabold shadow-sm transition-transform hover:scale-110 sm:h-11 sm:min-w-[2.75rem] ${styles.badge} ${
                        isLatest
                          ? 'ring-2 ring-emerald-500 ring-offset-2 ring-offset-white motion-safe:animate-pop-in dark:ring-offset-navy-800'
                          : ''
                      }`}
                    >
                      {badge.text}
                    </span>

                    <span className="font-mono text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                      {ball.over}.{ball.ball}
                    </span>

                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        isLatest
                          ? 'bg-emerald-500 motion-safe:animate-pulse'
                          : 'bg-transparent'
                      }`}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Latest delivery */}
          {latest && latestBadge && (
            <div
              key={getBallKey(latest)}
              className={`mt-5 flex items-center gap-3 rounded-xl border p-3 motion-safe:animate-fade-in-up sm:p-4 ${latestStyle.card}`}
            >
              <div
                className={`flex h-12 min-w-[3rem] shrink-0 items-center justify-center rounded-xl border px-2 font-mono text-lg font-extrabold ${latestStyle.badge}`}
              >
                {latestBadge.text}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Latest Delivery
                  </span>

                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />

                  <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                    {latest.over}.{latest.ball}
                  </span>
                </div>

                <h3 className={`mt-1 text-sm font-extrabold ${latestStyle.text}`}>
                  {getDeliveryTitle(latest, latestBadge)}
                </h3>

                <p className="mt-1 break-words text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {commentary}
                </p>

                {hasAI && (
                  <span className="mt-2 inline-flex items-center gap-1 rounded-md bg-violet-500/10 px-2 py-1 text-[10px] font-semibold text-violet-600 dark:text-violet-400">
                    <Sparkles className="h-3 w-3" />
                    AI Commentary
                  </span>
                )}
              </div>

              <div className="hidden shrink-0 text-right sm:block">
                <p className="text-[10px] font-semibold uppercase text-slate-500 dark:text-slate-400">
                  Score
                </p>

                <p className="mt-1 font-mono text-lg font-extrabold text-slate-900 dark:text-white">
                  {latest.totalRuns ?? '—'}/
                  {latest.totalWickets ?? '—'}
                </p>
              </div>
            </div>
          )}

          {/* Colour legend */}
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-200 pt-3 dark:border-slate-800">
            {LEGEND.map((item) => (
              <span
                key={item.label}
                className="inline-flex items-center gap-1.5 text-[10px] font-medium text-slate-500 dark:text-slate-400 sm:text-[11px]"
              >
                <span className={`h-2 w-2 rounded-full ${item.color}`} />

                {item.label}
              </span>
            ))}
          </div>
        </>
      )}

      {/* Automatically generated innings summary */}
      <InningsSummary summary={latestSummary} />
    </section>
  );
}