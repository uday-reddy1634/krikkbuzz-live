import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import {
  AlertCircle,
  Eye,
  EyeOff,
  Loader2,
  UserPlus,
  UserRound,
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
  CheckCircle2,
  LogIn,
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const FEATURES = [
  {
    icon: Activity,
    title: 'Never Miss a Delivery',
    description: 'Follow real-time cricket scores and commentary.',
  },
  {
    icon: Target,
    title: 'Predict Every Over',
    description: 'Test your cricket knowledge and earn points.',
  },
  {
    icon: Trophy,
    title: 'Become a Champion',
    description: 'Compete with fans on the leaderboard.',
  },
  {
    icon: MessageCircle,
    title: 'Join the Fan Community',
    description: 'Share your excitement in live fan chat.',
  },
  {
    icon: Sparkles,
    title: 'AI-Powered Cricket Insights',
    description: 'Explore match summaries and intelligent analysis.',
  },
];

// Password strength indicator
function getPasswordStrength(password) {
  if (!password) return 0;

  let strength = 0;

  if (password.length >= 8) strength++;
  if (password.length >= 12) strength++;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) {
    strength++;
  }
  if (/[0-9]/.test(password) && /[^a-zA-Z0-9]/.test(password)) {
    strength++;
  }

  return strength;
}

const STRENGTH_STYLES = [
  {
    label: 'Too short',
    bar: 'bg-rose-500',
    text: 'text-rose-500',
  },
  {
    label: 'Weak',
    bar: 'bg-rose-500',
    text: 'text-rose-500',
  },
  {
    label: 'Fair',
    bar: 'bg-amber-500',
    text: 'text-amber-500',
  },
  {
    label: 'Good',
    bar: 'bg-sky-500',
    text: 'text-sky-500',
  },
  {
    label: 'Strong',
    bar: 'bg-emerald-500',
    text: 'text-emerald-500',
  },
];

export default function SignupPage() {
  const { signup } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [confirmPassword, setConfirmPassword] =
    useState('');

  const [showPassword, setShowPassword] =
    useState(false);

  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  const [submitting, setSubmitting] =
    useState(false);

  const [error, setError] = useState(null);

  const submittingRef = useRef(false);

  const passwordBytes =
    new TextEncoder().encode(password).length;

  const validPasswordLength =
    password.length >= 8 && passwordBytes <= 72;

  const passwordsMatch =
    confirmPassword.length > 0 &&
    password === confirmPassword;

  const strength = password.length < 8
    ? 0
    : getPasswordStrength(password);

  const strengthStyle = STRENGTH_STYLES[strength];

  // Handle signup
  const handleSubmit = async (event) => {
    event.preventDefault();

    if (submittingRef.current) return;

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    // Name validation
    if (
      trimmedName.length < 2 ||
      trimmedName.length > 80
    ) {
      setError(
        'Full name must contain between 2 and 80 characters.'
      );

      return;
    }

    // Email validation
    if (
      trimmedEmail.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)
    ) {
      setError('Please enter a valid email address.');

      return;
    }

    // Password validation
    if (!validPasswordLength) {
      setError(
        'Password must contain at least 8 characters and must not exceed 72 bytes.'
      );

      return;
    }

    // Confirm password validation
    if (password !== confirmPassword) {
      setError('Passwords do not match.');

      return;
    }

    submittingRef.current = true;

    setSubmitting(true);
    setError(null);

    try {
      const result = await signup({
        name: trimmedName,
        email: trimmedEmail,
        password,
      });

      if (result.authenticated) {
        toast.success(
          'Account created! Welcome to Krikkbuzz Live.'
        );

        navigate('/', {
          replace: true,
        });
      } else {
        toast.success(
          'Account created! Please sign in to continue.'
        );

        navigate('/login', {
          replace: true,
        });
      }
    } catch (err) {
      setError(
        err.message ||
          'Could not create account. Please try again.'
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

        {/* Main signup container */}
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

                  Join the Cricket Community
                </div>

                <h2 className="text-4xl font-extrabold leading-tight tracking-tight xl:text-5xl">
                  Don't Just
                  <br />

                  Watch Cricket.
                  <br />

                  <span className="text-emerald-400">
                    Be Part of It.
                  </span>
                </h2>

                <p className="mt-5 max-w-sm text-sm leading-relaxed text-emerald-100/65">
                  Turn your passion for cricket into
                  predictions, points and unforgettable
                  match experiences.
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
                    Your cricket journey starts here. 🏏
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Right signup panel */}
          <section className="flex min-w-0 items-center bg-white p-5 dark:bg-navy-800 sm:p-10 xl:p-14">

            <div className="mx-auto w-full max-w-md">

              {/* Mobile branding */}
              <div className="mb-6 flex items-center gap-2 lg:hidden">

                <Activity className="h-6 w-6 text-emerald-500" />

                <span className="text-lg font-extrabold text-slate-900 dark:text-white">
                  Krikkbuzz

                  <span className="ml-1 text-emerald-500">
                    Live
                  </span>
                </span>
              </div>

              {/* Signup heading */}
              <div className="mb-7">

                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-500/20 bg-emerald-500/10">

                  <UserPlus className="h-7 w-7 text-emerald-600 dark:text-emerald-400" />
                </div>

                <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
                  Join the Game!
                </h1>

                <p className="mt-2 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                  Create your free fan account and
                  start your cricket journey.
                </p>
              </div>

              {/* Signup error */}
              {error && (
                <div
                  role="alert"
                  className="mb-5 flex items-start gap-2 rounded-xl border border-rose-500/25 bg-rose-500/10 p-3.5 text-xs leading-relaxed text-rose-600 dark:text-rose-400"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />

                  <span>{error}</span>
                </div>
              )}

              {/* Signup form */}
              <form
                onSubmit={handleSubmit}
                className="space-y-4"
              >

                {/* Full name */}
                <div>
                  <label
                    htmlFor="signup-name"
                    className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Full name
                  </label>

                  <div className="relative">

                    <UserRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                    <input
                      id="signup-name"
                      type="text"
                      autoComplete="name"
                      minLength={2}
                      maxLength={80}
                      required
                      disabled={submitting}
                      value={name}
                      onChange={(event) => {
                        setName(event.target.value);
                        setError(null);
                      }}
                      placeholder="Enter your full name"
                      className="input-field !py-3.5 !pl-11"
                    />
                  </div>
                </div>

                {/* Email */}
                <div>
                  <label
                    htmlFor="signup-email"
                    className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Email address
                  </label>

                  <div className="relative">

                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                    <input
                      id="signup-email"
                      type="email"
                      autoComplete="email"
                      maxLength={254}
                      required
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
                    htmlFor="signup-password"
                    className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Password
                  </label>

                  <div className="relative">

                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                    <input
                      id="signup-password"
                      type={
                        showPassword
                          ? 'text'
                          : 'password'
                      }
                      autoComplete="new-password"
                      minLength={8}
                      maxLength={72}
                      required
                      disabled={submitting}
                      value={password}
                      onChange={(event) => {
                        setPassword(event.target.value);
                        setError(null);
                      }}
                      placeholder="At least 8 characters"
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

                  {/* Password strength bars */}
                  <div className="mt-3">

                    <div className="flex gap-1.5">

                      {[1, 2, 3, 4].map((level) => (
                        <div
                          key={level}
                          className={`h-1.5 flex-1 rounded-full transition-colors ${
                            password && level <= strength
                              ? strengthStyle.bar
                              : 'bg-slate-200 dark:bg-slate-700'
                          }`}
                        />
                      ))}
                    </div>

                    <div className="mt-2 flex items-center justify-between gap-2">

                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        Password strength
                      </span>

                      {password && (
                        <span
                          className={`text-[11px] font-bold ${strengthStyle.text}`}
                        >
                          {strengthStyle.label}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Password requirement */}
                  <div className="mt-2 flex items-center gap-1.5">

                    <CheckCircle2
                      className={`h-3.5 w-3.5 shrink-0 ${
                        validPasswordLength
                          ? 'text-emerald-500'
                          : 'text-slate-400'
                      }`}
                    />

                    <span
                      className={`text-[11px] ${
                        validPasswordLength
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      Minimum 8 characters, maximum 72 bytes
                    </span>
                  </div>
                </div>

                {/* Confirm password */}
                <div>
                  <label
                    htmlFor="signup-confirm-password"
                    className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Confirm password
                  </label>

                  <div className="relative">

                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                    <input
                      id="signup-confirm-password"
                      type={
                        showConfirmPassword
                          ? 'text'
                          : 'password'
                      }
                      autoComplete="new-password"
                      required
                      maxLength={72}
                      disabled={submitting}
                      value={confirmPassword}
                      onChange={(event) => {
                        setConfirmPassword(
                          event.target.value
                        );

                        setError(null);
                      }}
                      placeholder="Re-enter your password"
                      className="input-field !py-3.5 !pl-11 !pr-12"
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setShowConfirmPassword(
                          (previous) => !previous
                        )
                      }
                      aria-label={
                        showConfirmPassword
                          ? 'Hide confirm password'
                          : 'Show confirm password'
                      }
                      aria-pressed={showConfirmPassword}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 transition-colors hover:text-emerald-500"
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>

                  {/* Password matching status */}
                  {confirmPassword && (
                    <div
                      aria-live="polite"
                      className={`mt-2 flex items-center gap-1.5 text-[11px] font-medium ${
                        passwordsMatch
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-500'
                      }`}
                    >
                      {passwordsMatch ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />

                          Passwords match
                        </>
                      ) : (
                        <>
                          <AlertCircle className="h-3.5 w-3.5" />

                          Passwords do not match
                        </>
                      )}
                    </div>
                  )}
                </div>

                {/* Fan role information */}
                <div className="flex items-start gap-2.5 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3">

                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />

                  <div>
                    <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      Standard Fan Account
                    </p>

                    <p className="mt-1 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                      All public signups receive the fan
                      role with access to predictions,
                      rankings and live fan chat.
                    </p>
                  </div>
                </div>

                {/* Create account button */}
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-500/15 transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />

                      Creating account...
                    </>
                  ) : (
                    <>
                      <UserPlus className="h-4 w-4" />

                      Create Account

                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </form>

              {/* Divider */}
              <div className="my-6 flex items-center gap-3">

                <div className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />

                <span className="text-xs text-slate-400">
                  Already a member?
                </span>

                <div className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
              </div>

              {/* Login link */}
              <Link
                to="/login"
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-500/40 px-4 py-3.5 text-sm font-bold text-emerald-600 transition-colors hover:bg-emerald-500/10 dark:text-emerald-400"
              >
                <LogIn className="h-4 w-4" />

                Sign In
              </Link>

              {/* Security footer */}
              <div className="mt-6 flex items-center justify-center gap-2">

                <ShieldCheck className="h-4 w-4 text-emerald-500" />

                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Protected account registration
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