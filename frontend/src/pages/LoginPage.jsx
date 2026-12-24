import { useRef, useState } from 'react';

import {
  Link,
  useLocation,
  useNavigate,
} from 'react-router-dom';

import {
  AlertCircle,
  Eye,
  EyeOff,
  Loader2,
  LogIn,
  Mail,
  Lock,
  ArrowRight,
  ArrowLeft,
  Activity,
  Target,
  Trophy,
  MessageCircle,
  Sparkles,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const FEATURES = [
  {
    icon: Activity,
    title: 'Real-time Cricket Scores',
    description: 'Follow every delivery as it happens.',
  },
  {
    icon: Target,
    title: 'Predict and Earn Points',
    description: 'Put your cricket knowledge to the test.',
  },
  {
    icon: Trophy,
    title: 'Competitive Leaderboard',
    description: 'Climb the rankings and become a champion.',
  },
  {
    icon: MessageCircle,
    title: 'Live Fan Chat',
    description: 'Share the excitement with cricket fans.',
  },
  {
    icon: Sparkles,
    title: 'AI Match Assistant',
    description: 'Discover intelligent match insights.',
  },
];

export default function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [showPassword, setShowPassword] =
    useState(false);

  const [submitting, setSubmitting] =
    useState(false);

  const [error, setError] = useState(null);

  const submittingRef = useRef(false);

  // Allow only internal redirect paths
  const requestedPath = location.state?.from;

  const redirectTo =
    typeof requestedPath === 'string' &&
    requestedPath.startsWith('/') &&
    !requestedPath.startsWith('//') &&
    !requestedPath.includes('\\')
      ? requestedPath
      : '/';

  // Handle login
  const handleSubmit = async (event) => {
    event.preventDefault();

    if (submittingRef.current) return;

    if (!email.trim() || !password) {
      setError(
        'Please enter both your email and password.'
      );

      return;
    }

    submittingRef.current = true;

    setSubmitting(true);
    setError(null);

    try {
      const user = await login({
        email: email.trim(),
        password,
      });

      toast.success(
        `Welcome back${
          user?.name ? `, ${user.name}` : ''
        }!`
      );

      // Redirect administrators to admin dashboard
      if (
        user?.role === 'admin' &&
        redirectTo === '/'
      ) {
        navigate('/admin', {
          replace: true,
        });
      } else {
        navigate(redirectTo, {
          replace: true,
        });
      }
    } catch (err) {
      setError(
        err.message ||
          'Login failed. Please check your credentials.'
      );
    } finally {
      submittingRef.current = false;

      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-6xl items-center px-4 py-8 sm:px-6 lg:px-8">

      <div className="w-full">

        {/* Back to live match */}
        <Link
          to="/"
          className="mb-5 inline-flex items-center gap-2 text-xs font-semibold text-slate-500 transition-colors hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400"
        >
          <ArrowLeft className="h-4 w-4" />

          Back to Live Match
        </Link>

        {/* Main login container */}
        <div className="card grid overflow-hidden shadow-xl lg:grid-cols-2">

          {/* Left branding panel */}
          <section className="relative hidden overflow-hidden bg-gradient-to-br from-emerald-950 via-teal-950 to-slate-950 p-8 text-white lg:flex lg:flex-col xl:p-12">

            {/* Decorative background */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-emerald-500/20 blur-3xl"
            />

            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-20 -left-20 h-72 w-72 rounded-full bg-teal-500/10 blur-3xl"
            />

            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-28 top-1/3 h-80 w-80 rounded-full border border-emerald-500/10"
            />

            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-16 top-1/3 h-56 w-56 rounded-full border border-emerald-500/10"
            />

            <div className="relative flex h-full flex-col">

              {/* Brand */}
              <div className="flex items-center gap-3">

                <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-400/25 bg-emerald-500/15">

                  <Activity className="h-7 w-7 text-emerald-400" />
                </div>

                <div>
                  <h2 className="text-xl font-extrabold tracking-tight">
                    Krikkbuzz
                    <span className="ml-1 text-emerald-400">
                      Live
                    </span>
                  </h2>

                  <p className="text-[10px] uppercase tracking-widest text-emerald-200/60">
                    Cricket Match Centre
                  </p>
                </div>
              </div>

              {/* Hero content */}
              <div className="mb-9 mt-12">

                <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-500/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">

                  <span className="h-2 w-2 rounded-full bg-emerald-400 motion-safe:animate-pulse" />

                  Real-time Cricket Experience
                </div>

                <h2 className="text-4xl font-extrabold leading-tight tracking-tight xl:text-5xl">
                  Every Ball.
                  <br />

                  Every Moment.
                  <br />

                  <span className="text-emerald-400">
                    Live the Game.
                  </span>
                </h2>

                <p className="mt-5 max-w-sm text-sm leading-relaxed text-emerald-100/65">
                  Experience cricket like never before.
                  Follow live scores, predict match
                  outcomes and connect with fans.
                </p>
              </div>

              {/* Platform features */}
              <div className="space-y-5">

                {FEATURES.map((feature) => {
                  const Icon = feature.icon;

                  return (
                    <div
                      key={feature.title}
                      className="flex items-center gap-3"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-400/15 bg-emerald-500/10">

                        <Icon className="h-5 w-5 text-emerald-400" />
                      </div>

                      <div>
                        <p className="text-sm font-bold text-white">
                          {feature.title}
                        </p>

                        <p className="mt-0.5 text-xs text-emerald-100/60">
                          {feature.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Branding footer */}
              <div className="mt-auto pt-10">

                <div className="border-t border-emerald-400/15 pt-5">

                  <p className="text-xs text-emerald-100/50">
                    Built for the love of cricket. 🏏
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Right login panel */}
          <section className="flex min-w-0 items-center bg-white p-5 dark:bg-navy-800 sm:p-10 xl:p-14">

            <div className="mx-auto w-full max-w-md">

              {/* Mobile branding */}
              <div className="mb-8 flex items-center gap-2 lg:hidden">

                <Activity className="h-6 w-6 text-emerald-500" />

                <span className="text-lg font-extrabold text-slate-900 dark:text-white">
                  Krikkbuzz
                  <span className="ml-1 text-emerald-500">
                    Live
                  </span>
                </span>
              </div>

              {/* Login heading */}
              <div className="mb-8">

                <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-500/20 bg-emerald-500/10">

                  <LogIn className="h-7 w-7 text-emerald-600 dark:text-emerald-400" />
                </div>

                <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
                  Welcome back!
                </h1>

                <p className="mt-2 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                  Sign in to continue your cricket
                  journey.
                </p>
              </div>

              {/* Login error */}
              {error && (
                <div
                  role="alert"
                  className="mb-5 flex items-start gap-2 rounded-xl border border-rose-500/25 bg-rose-500/10 p-3.5 text-xs leading-relaxed text-rose-600 dark:text-rose-400"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />

                  <span>{error}</span>
                </div>
              )}

              {/* Login form */}
              <form
                onSubmit={handleSubmit}
                className="space-y-5"
              >

                {/* Email */}
                <div>
                  <label
                    htmlFor="login-email"
                    className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Email address
                  </label>

                  <div className="relative">

                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                    <input
                      id="login-email"
                      type="email"
                      autoComplete="email"
                      required
                      maxLength={254}
                      disabled={submitting}
                      value={email}
                      onChange={(event) => {
                        setEmail(event.target.value);
                        setError(null);
                      }}
                      placeholder="you@example.com"
                      className="input-field !py-3.5 !pl-11"
                    />
                  </div>
                </div>

                {/* Password */}
                <div>
                  <label
                    htmlFor="login-password"
                    className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Password
                  </label>

                  <div className="relative">

                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                    <input
                      id="login-password"
                      type={
                        showPassword
                          ? 'text'
                          : 'password'
                      }
                      autoComplete="current-password"
                      required
                      disabled={submitting}
                      value={password}
                      onChange={(event) => {
                        setPassword(event.target.value);
                        setError(null);
                      }}
                      placeholder="Enter your password"
                      className="input-field !py-3.5 !pl-11 !pr-12"
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setShowPassword(
                          (previous) => !previous
                        )
                      }
                      aria-label={
                        showPassword
                          ? 'Hide password'
                          : 'Show password'
                      }
                      aria-pressed={showPassword}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 transition-colors hover:text-emerald-500"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Sign in button */}
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-500/15 transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />

                      Signing in...
                    </>
                  ) : (
                    <>
                      Sign In

                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </form>

              {/* Divider */}
              <div className="my-7 flex items-center gap-3">

                <div className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />

                <span className="text-xs text-slate-400">
                  New here?
                </span>

                <div className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
              </div>

              {/* Signup link */}
              <div className="text-center">

                <p className="mb-4 text-sm text-slate-500 dark:text-slate-400">
                  Join the Krikkbuzz Live community.
                </p>

                <Link
                  to="/signup"
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-500/40 px-4 py-3.5 text-sm font-bold text-emerald-600 transition-colors hover:bg-emerald-500/10 dark:text-emerald-400"
                >
                  <UserPlus className="h-4 w-4" />

                  Create a Fan Account
                </Link>
              </div>

              {/* Security footer */}
              <div className="mt-8 flex items-center justify-center gap-2">

                <ShieldCheck className="h-4 w-4 text-emerald-500" />

                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Protected account access
                </span>
              </div>
            </div>
          </section>
        </div>

        {/* Page footer */}
        <p className="mt-6 text-center text-xs text-slate-500 dark:text-slate-400">
          © {new Date().getFullYear()} Krikkbuzz Live.
          All rights reserved.
        </p>
      </div>
    </div>
  );
}
