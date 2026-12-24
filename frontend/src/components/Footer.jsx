import { Link } from 'react-router-dom';

import {
  Activity,
  Target,
  Trophy,
  Sparkles,
  MessageCircle,
  Radio,
  Heart,
  ArrowUpRight,
  Info,
} from 'lucide-react';

const QUICK_LINKS = [
  {
    to: '/',
    label: 'Live Match',
    icon: Activity,
  },
  {
    to: '/predictions',
    label: 'Predictions',
    icon: Target,
  },
  {
    to: '/leaderboard',
    label: 'Leaderboard',
    icon: Trophy,
  },
  {
    to: '/ai-assistant',
    label: 'AI Assistant',
    icon: Sparkles,
  },
];

const FEATURES = [
  {
    label: 'Real-time Cricket Scores',
    icon: Radio,
  },
  {
    label: 'Ball-by-ball Commentary',
    icon: Activity,
  },
  {
    label: 'Live Fan Chat',
    icon: MessageCircle,
  },
  {
    label: 'AI Match Insights',
    icon: Sparkles,
  },
];

export default function Footer() {
  return (
    <footer className="relative mt-10 border-t border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-navy-950">

      {/* Top accent line */}
      <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-emerald-600 via-teal-400 to-emerald-600" />

      <div className="mx-auto max-w-7xl px-4 pb-5 pt-10 sm:px-6 lg:px-8">

        {/* Main footer content */}
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">

          {/* Brand section */}
          <div className="sm:col-span-2">

            <Link
              to="/"
              className="inline-flex items-center gap-3"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 text-white shadow-lg shadow-emerald-500/20">

                <Activity
                  className="h-6 w-6"
                  strokeWidth={2.5}
                />
              </div>

              <div>
                <h2 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                  Krikkbuzz

                  <span className="ml-1 text-emerald-500">
                    Live
                  </span>
                </h2>

                <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                  Cricket Match Centre
                </p>
              </div>
            </Link>

            <h3 className="mt-5 text-lg font-extrabold text-slate-900 dark:text-white">
              Every Ball. Every Moment.
            </h3>

            <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-500 dark:text-slate-400">
              Experience cricket through real-time
              scores, ball-by-ball commentary,
              over-by-over predictions, competitive
              rankings, fan conversations and
              AI-powered match insights.
            </p>

            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">

              <Activity className="h-3.5 w-3.5" />

              Interactive Cricket Experience
            </div>
          </div>

          {/* Quick links */}
          <div>
            <h3 className="mb-5 text-sm font-extrabold text-slate-900 dark:text-white">
              Quick Links
            </h3>

            <nav
              aria-label="Footer navigation"
              className="space-y-3"
            >
              {QUICK_LINKS.map((item) => {
                const Icon = item.icon;

                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="group flex w-fit items-center gap-2.5 text-sm text-slate-500 transition-colors hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400"
                  >
                    <Icon className="h-4 w-4 text-emerald-500" />

                    {item.label}

                    <ArrowUpRight className="h-3 w-3 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" />
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Platform features */}
          <div>
            <h3 className="mb-5 text-sm font-extrabold text-slate-900 dark:text-white">
              Platform Features
            </h3>

            <div className="space-y-3">

              {FEATURES.map((feature) => {
                const Icon = feature.icon;

                return (
                  <div
                    key={feature.label}
                    className="flex items-center gap-2.5 text-sm text-slate-500 dark:text-slate-400"
                  >
                    <Icon className="h-4 w-4 shrink-0 text-emerald-500" />

                    {feature.label}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Demo match disclaimer */}
        <div className="mt-8 flex items-start gap-2.5 rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-navy-900">

          <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-500" />

          <div>
            <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Demonstration Platform
            </p>

            <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Cricket matches on this platform are
              simulated for demonstration purposes.
              Predictions and leaderboard points are
              for entertainment and do not involve
              real-money betting.
            </p>
          </div>
        </div>

        {/* Bottom footer */}
        <div className="mt-6 flex flex-col items-center justify-between gap-3 border-t border-slate-200 pt-5 text-center sm:flex-row sm:text-left dark:border-slate-800">

          <p className="text-xs text-slate-500 dark:text-slate-400">
            © {new Date().getFullYear()} Krikkbuzz Live.
          </p>

          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">

            Built with

            <Heart className="h-3.5 w-3.5 fill-rose-500 text-rose-500" />

            for the love of cricket.

            <span>🏏</span>
          </div>
        </div>
      </div>
    </footer>
  );
}