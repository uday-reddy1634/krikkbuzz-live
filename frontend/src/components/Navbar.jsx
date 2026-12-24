import { useEffect, useRef, useState } from 'react';

import {
  Link,
  NavLink,
  useNavigate,
  useLocation,
} from 'react-router-dom';

import {
  Activity,
  Sparkles,
  LogOut,
  LogIn,
  Menu,
  Moon,
  ShieldCheck,
  Sun,
  Target,
  Trophy,
  UserPlus,
  ChevronDown,
  ChevronRight,
  X,
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';

const BASE_LINKS = [
  {
    to: '/',
    label: 'Live Match',
    icon: Activity,
    end: true,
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

const ADMIN_LINK = {
  to: '/admin',
  label: 'Admin Dashboard',
  icon: ShieldCheck,
};

// Generate profile initials
function getInitials(name) {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word.charAt(0))
      .join('')
      .toUpperCase() || 'U'
  );
}

// Reusable profile avatar
function ProfileAvatar({ name, isAdmin }) {
  return (
    <div
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold ${
        isAdmin
          ? 'border border-violet-500/20 bg-violet-500/15 text-violet-600 dark:text-violet-400'
          : 'border border-emerald-500/20 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
      }`}
    >
      {getInitials(name)}
    </div>
  );
}

// Reusable role badge
function RoleBadge({ isAdmin }) {
  return (
    <span
      className={`inline-flex w-fit items-center gap-1 rounded-md px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
        isAdmin
          ? 'bg-violet-500/10 text-violet-600 dark:text-violet-400'
          : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
      }`}
    >
      {isAdmin && (
        <ShieldCheck className="h-3 w-3" />
      )}

      {isAdmin ? 'Admin' : 'Fan'}
    </span>
  );
}

// Reusable theme toggle
function ThemeButton({ isDark, toggleTheme }) {
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={
        isDark
          ? 'Switch to light mode'
          : 'Switch to dark mode'
      }
      title={
        isDark
          ? 'Switch to light mode'
          : 'Switch to dark mode'
      }
      className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 transition-colors hover:border-emerald-500/30 hover:bg-emerald-500/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:border-slate-800 dark:bg-navy-900"
    >
      {isDark ? (
        <Sun className="h-5 w-5 text-amber-400" />
      ) : (
        <Moon className="h-5 w-5 text-slate-600" />
      )}
    </button>
  );
}

export default function Navbar() {
  const {
    user,
    isAuthenticated,
    isAdmin,
    logout,
  } = useAuth();

  const { isDark, toggleTheme } = useTheme();

  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileOpen, setMobileOpen] =
    useState(false);

  const [profileOpen, setProfileOpen] =
    useState(false);

  const profileRef = useRef(null);
  const profileButtonRef = useRef(null);
  const mobileButtonRef = useRef(null);
  const headerRef = useRef(null);

  const displayName =
    user?.name || user?.email || 'User';

  const navLinks = isAdmin
    ? [...BASE_LINKS, ADMIN_LINK]
    : BASE_LINKS;

  // Close menus whenever the route changes
  useEffect(() => {
    setMobileOpen(false);
    setProfileOpen(false);
  }, [location.pathname]);

  // Close menus on outside click or Escape
  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (
        profileRef.current &&
        !profileRef.current.contains(event.target)
      ) {
        setProfileOpen(false);
      }

      if (
        headerRef.current &&
        !headerRef.current.contains(event.target)
      ) {
        setMobileOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key !== 'Escape') return;

      if (profileOpen) {
        setProfileOpen(false);
        profileButtonRef.current?.focus();
      }

      if (mobileOpen) {
        setMobileOpen(false);
        mobileButtonRef.current?.focus();
      }
    };

    document.addEventListener(
      'pointerdown',
      handleOutsideClick
    );

    document.addEventListener(
      'keydown',
      handleKeyDown
    );

    return () => {
      document.removeEventListener(
        'pointerdown',
        handleOutsideClick
      );

      document.removeEventListener(
        'keydown',
        handleKeyDown
      );
    };
  }, [profileOpen, mobileOpen]);

  // Reset menus when switching screen sizes
  useEffect(() => {
    const mediaQuery = window.matchMedia(
      '(min-width: 1280px)'
    );

    const handleScreenChange = () => {
      setMobileOpen(false);
      setProfileOpen(false);
    };

    mediaQuery.addEventListener(
      'change',
      handleScreenChange
    );

    return () => {
      mediaQuery.removeEventListener(
        'change',
        handleScreenChange
      );
    };
  }, []);

  // Handle logout
  const handleLogout = () => {
    logout();

    setMobileOpen(false);
    setProfileOpen(false);

    toast.info('You have been logged out.');

    navigate('/', {
      replace: true,
    });
  };

  const desktopLinkClasses = ({ isActive }) =>
    `relative inline-flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
      isActive
        ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-navy-800 dark:hover:text-white'
    }`;

  const mobileLinkClasses = ({ isActive }) =>
    `flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold transition-colors ${
      isActive
        ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
        : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-navy-800'
    }`;

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 shadow-sm backdrop-blur-xl dark:border-slate-800 dark:bg-navy-950/95"
    >

      {/* Top accent line */}
      <div
        aria-hidden="true"
        className="h-0.5 bg-gradient-to-r from-emerald-600 via-teal-400 to-emerald-600"
      />

      {/* Main navigation */}
      <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-3 px-4 py-2 sm:px-6 lg:px-8">

        {/* Brand logo */}
        <Link
          to="/"
          onClick={() => {
            setMobileOpen(false);
            setProfileOpen(false);
          }}
          className="group flex min-w-0 shrink-0 items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
        >
          <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 text-white shadow-lg shadow-emerald-500/20 transition-transform group-hover:scale-105">

            <Activity
              className="h-6 w-6"
              strokeWidth={2.5}
            />
          </span>

          <span className="flex flex-col leading-tight">

            <span className="whitespace-nowrap text-base font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-lg">
              Krikkbuzz

              <span className="ml-1 text-emerald-600 dark:text-emerald-400">
                Live
              </span>
            </span>

            <span className="text-[9px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Cricket Match Centre
            </span>
          </span>
        </Link>

        {/* Desktop navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-1 xl:flex"
        >
          {navLinks.map(
            ({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={desktopLinkClasses}
              >
                {({ isActive }) => (
                  <>
                    <Icon className="h-4 w-4 shrink-0" />

                    <span>{label}</span>

                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-3 -bottom-1 h-0.5 rounded-full bg-emerald-500"
                      />
                    )}
                  </>
                )}
              </NavLink>
            )
          )}
        </nav>

        {/* Desktop actions */}
        <div className="hidden shrink-0 items-center gap-3 xl:flex">

          <ThemeButton
            isDark={isDark}
            toggleTheme={toggleTheme}
          />

          <div className="h-8 w-px bg-slate-200 dark:bg-slate-800" />

          {isAuthenticated ? (

            /* User profile dropdown */
            <div
              ref={profileRef}
              className="relative"
            >
              <button
                ref={profileButtonRef}
                type="button"
                onClick={() =>
                  setProfileOpen(
                    (previous) => !previous
                  )
                }
                aria-expanded={profileOpen}
                aria-controls="profile-dropdown"
                className={`flex items-center gap-2.5 rounded-xl border p-1.5 pr-2.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                  profileOpen
                    ? 'border-emerald-500/30 bg-emerald-500/5'
                    : 'border-slate-200 bg-slate-50 hover:border-emerald-500/30 dark:border-slate-800 dark:bg-navy-900'
                }`}
              >
                <ProfileAvatar
                  name={displayName}
                  isAdmin={isAdmin}
                />

                <div className="min-w-0 text-left">

                  <p className="max-w-[110px] truncate text-xs font-bold text-slate-900 dark:text-white">
                    {displayName}
                  </p>

                  <RoleBadge isAdmin={isAdmin} />
                </div>

                <ChevronDown
                  className={`h-4 w-4 text-slate-400 transition-transform ${
                    profileOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {/* Profile dropdown content */}
              {profileOpen && (
                <div
                  id="profile-dropdown"
                  className="card absolute right-0 top-full z-50 mt-3 w-64 overflow-hidden shadow-xl"
                >

                  {/* Profile details */}
                  <div className="border-b border-slate-200 p-4 dark:border-slate-800">

                    <div className="flex items-center gap-3">

                      <ProfileAvatar
                        name={displayName}
                        isAdmin={isAdmin}
                      />

                      <div className="min-w-0 flex-1">

                        <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                          {displayName}
                        </p>

                        <p className="mt-1 truncate text-[11px] text-slate-500 dark:text-slate-400">
                          {user?.email || ''}
                        </p>

                        <div className="mt-2">
                          <RoleBadge isAdmin={isAdmin} />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Profile quick links */}
                  <div className="space-y-1 p-2">

                    {isAdmin ? (
                      <Link
                        to="/admin"
                        onClick={() =>
                          setProfileOpen(false)
                        }
                        className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-violet-500/10 hover:text-violet-500 dark:text-slate-300"
                      >
                        <ShieldCheck className="h-4 w-4 text-violet-500" />

                        Admin Dashboard
                      </Link>
                    ) : (
                      <Link
                        to="/predictions"
                        onClick={() =>
                          setProfileOpen(false)
                        }
                        className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-emerald-500/10 hover:text-emerald-500 dark:text-slate-300"
                      >
                        <Target className="h-4 w-4 text-emerald-500" />

                        My Predictions
                      </Link>
                    )}

                    <Link
                      to="/leaderboard"
                      onClick={() =>
                        setProfileOpen(false)
                      }
                      className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-emerald-500/10 hover:text-emerald-500 dark:text-slate-300"
                    >
                      <Trophy className="h-4 w-4 text-amber-500" />

                      Leaderboard
                    </Link>

                    <button
                      type="button"
                      onClick={toggleTheme}
                      className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-navy-900"
                    >
                      {isDark ? (
                        <Sun className="h-4 w-4 text-amber-500" />
                      ) : (
                        <Moon className="h-4 w-4 text-slate-500" />
                      )}

                      {isDark
                        ? 'Light Mode'
                        : 'Dark Mode'}
                    </button>
                  </div>

                  {/* Logout */}
                  <div className="border-t border-slate-200 p-2 dark:border-slate-800">

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-xs font-bold text-rose-500 transition-colors hover:bg-rose-500/10"
                    >
                      <LogOut className="h-4 w-4" />

                      Logout
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (

            /* Guest actions */
            <div className="flex items-center gap-2">

              <Link
                to="/login"
                className="btn-secondary !px-3 !py-2.5 text-xs"
              >
                <LogIn className="h-3.5 w-3.5" />

                Login
              </Link>

              <Link
                to="/signup"
                className="btn-primary !px-3 !py-2.5 text-xs"
              >
                <UserPlus className="h-3.5 w-3.5" />

                Signup
              </Link>
            </div>
          )}
        </div>

        {/* Mobile controls */}
        <div className="flex shrink-0 items-center gap-2 xl:hidden">

          <ThemeButton
            isDark={isDark}
            toggleTheme={toggleTheme}
          />

          <button
            ref={mobileButtonRef}
            type="button"
            onClick={() =>
              setMobileOpen(
                (previous) => !previous
              )
            }
            aria-label={
              mobileOpen
                ? 'Close navigation menu'
                : 'Open navigation menu'
            }
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
              mobileOpen
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-500'
                : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-navy-900 dark:text-slate-200'
            }`}
          >
            {mobileOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <div
          id="mobile-navigation"
          className="max-h-[calc(100dvh-4.5rem)] overflow-y-auto overscroll-contain border-t border-slate-200 bg-white px-4 pb-5 pt-4 shadow-lg dark:border-slate-800 dark:bg-navy-950 xl:hidden"
        >

          {/* Mobile profile */}
          {isAuthenticated && (
            <div className="mb-5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-navy-900">

              <div className="flex items-center gap-3">

                <ProfileAvatar
                  name={displayName}
                  isAdmin={isAdmin}
                />

                <div className="min-w-0 flex-1">

                  <p className="truncate text-sm font-extrabold text-slate-900 dark:text-white">
                    {displayName}
                  </p>

                  <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                    {user?.email || ''}
                  </p>

                  <div className="mt-1.5">
                    <RoleBadge isAdmin={isAdmin} />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Mobile links */}
          <p className="mb-2 px-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
            Explore
          </p>

          <nav
            aria-label="Mobile navigation"
            className="flex flex-col gap-1"
          >
            {navLinks.map(
              ({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  onClick={() =>
                    setMobileOpen(false)
                  }
                  className={mobileLinkClasses}
                >
                  {({ isActive }) => (
                    <>
                      <Icon className="h-5 w-5 shrink-0" />

                      <span className="flex-1">
                        {label}
                      </span>

                      {isActive ? (
                        <span className="h-2 w-2 rounded-full bg-emerald-500" />
                      ) : (
                        <ChevronRight className="h-4 w-4 text-slate-400" />
                      )}
                    </>
                  )}
                </NavLink>
              )
            )}
          </nav>

          {/* Mobile authentication actions */}
          <div className="mt-5 border-t border-slate-200 pt-4 dark:border-slate-800">

            {isAuthenticated ? (
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm font-bold text-rose-500 transition-colors hover:bg-rose-500 hover:text-white"
              >
                <LogOut className="h-4 w-4" />

                Logout
              </button>
            ) : (
              <div className="grid grid-cols-2 gap-3">

                <Link
                  to="/login"
                  onClick={() =>
                    setMobileOpen(false)
                  }
                  className="btn-secondary justify-center text-sm"
                >
                  <LogIn className="h-4 w-4" />

                  Login
                </Link>

                <Link
                  to="/signup"
                  onClick={() =>
                    setMobileOpen(false)
                  }
                  className="btn-primary justify-center text-sm"
                >
                  <UserPlus className="h-4 w-4" />

                  Signup
                </Link>
              </div>
            )}
          </div>

          {/* Mobile navigation footer */}
          <div className="mt-5 flex items-center justify-center gap-2">

            <Activity className="h-3.5 w-3.5 text-emerald-500" />

            <p className="text-[10px] text-slate-400">
              Every Ball. Every Moment.
            </p>
          </div>
        </div>
      )}
    </header>
  );
}