import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Sun, Sunset, Moon, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import companyLogo from '../../assets/company-logo.png';

export interface StaffWelcomeOverlayProps {
  onComplete: () => void;
}

type TimePeriod = 'morning' | 'afternoon' | 'evening' | 'night';

interface GreetingConfig {
  period: TimePeriod;
  headline: string;
  secondaryLine: string;
  subtitle: string;
  badge: string;
  orbPrimary: string;
  orbSecondary: string;
  accentText: string;
  barGradient: string;
  icon: React.ReactNode;
}

const getTimePeriod = (hour: number): TimePeriod => {
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 21) return 'evening';
  return 'night';
};

const getGreetingConfig = (hour: number): GreetingConfig => {
  const period = getTimePeriod(hour);
  switch (period) {
    case 'morning':
      return {
        period,
        headline: 'GOOD MORNING,',
        secondaryLine: 'WELCOME BACK',
        subtitle: "We're happy to have you here. Let's make today great.",
        badge: 'Morning Session',
        orbPrimary: 'bg-teal-400/25',
        orbSecondary: 'bg-sky-300/20',
        accentText: 'text-teal-200',
        barGradient: 'from-teal-400 via-sky-300 to-cyan-300',
        icon: <Sun className="w-3.5 h-3.5 text-amber-300" />,
      };
    case 'afternoon':
      return {
        period,
        headline: 'GOOD AFTERNOON,',
        secondaryLine: 'WELCOME BACK',
        subtitle: "We're happy to have you here. Keep up the great momentum.",
        badge: 'Afternoon Session',
        orbPrimary: 'bg-cyan-400/25',
        orbSecondary: 'bg-teal-400/20',
        accentText: 'text-cyan-200',
        barGradient: 'from-cyan-400 via-teal-300 to-emerald-300',
        icon: <Sun className="w-3.5 h-3.5 text-cyan-200" />,
      };
    case 'evening':
      return {
        period,
        headline: 'GOOD EVENING,',
        secondaryLine: 'WELCOME BACK',
        subtitle: "We're happy to have you here. Wishing you a smooth evening.",
        badge: 'Evening Session',
        orbPrimary: 'bg-teal-500/25',
        orbSecondary: 'bg-amber-400/18',
        accentText: 'text-amber-200',
        barGradient: 'from-teal-400 via-cyan-300 to-amber-300',
        icon: <Sunset className="w-3.5 h-3.5 text-amber-300" />,
      };
    default:
      return {
        period,
        headline: 'WELCOME BACK,',
        secondaryLine: 'GOOD TO SEE YOU',
        subtitle: "We're happy to have you here. Your workspace is ready.",
        badge: 'Night Session',
        orbPrimary: 'bg-teal-500/22',
        orbSecondary: 'bg-indigo-400/22',
        accentText: 'text-indigo-200',
        barGradient: 'from-teal-400 via-cyan-300 to-indigo-300',
        icon: <Moon className="w-3.5 h-3.5 text-indigo-200" />,
      };
  }
};

const formatDisplayNames = (
  rawName: string | null | undefined,
  email: string | undefined
): { firstName: string; fullName: string } => {
  const cleaned = (rawName || '').trim();
  if (cleaned) {
    const firstToken = cleaned.split(/\s+/)[0];
    return {
      firstName: firstToken.toUpperCase(),
      fullName: cleaned,
    };
  }

  if (email && email.includes('@')) {
    const prefix = email
      .split('@')[0]
      .replace(/[._-]+/g, ' ')
      .trim();
    if (prefix) {
      const words = prefix
        .split(/\s+/)
        .filter(Boolean)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());
      return {
        firstName: words[0].toUpperCase(),
        fullName: words.join(' '),
      };
    }
  }

  return {
    firstName: 'TEAM',
    fullName: 'Team Member',
  };
};

const PARTICLES = [
  { left: '10%', top: '76%', size: 2.5, dur: '6.5s', delay: '0.1s' },
  { left: '22%', top: '26%', size: 2, dur: '7.4s', delay: '0.7s' },
  { left: '38%', top: '84%', size: 3, dur: '6.1s', delay: '0.4s' },
  { left: '62%', top: '18%', size: 2.5, dur: '7.1s', delay: '0.9s' },
  { left: '78%', top: '74%', size: 3, dur: '6.8s', delay: '0.2s' },
  { left: '89%', top: '30%', size: 2, dur: '7.6s', delay: '1.1s' },
  { left: '14%', top: '48%', size: 2, dur: '7.9s', delay: '0.6s' },
  { left: '86%', top: '54%', size: 2.5, dur: '6.4s', delay: '0.8s' },
];

const HOLD_DURATION_MS = 2700;
const EXIT_DURATION_MS = 500;
const PROFILE_WAIT_CAP_MS = 900;

export const StaffWelcomeOverlay: React.FC<StaffWelcomeOverlayProps> = ({
  onComplete,
}) => {
  const { user, profile, role } = useAuth();
  const [exiting, setExiting] = useState(false);
  const [profileTimedOut, setProfileTimedOut] = useState(false);
  const [statusText, setStatusText] = useState('Personalizing your workspace...');

  const finishedRef = useRef(false);
  const exitTimerRef = useRef<number | null>(null);

  const greeting = useMemo(() => getGreetingConfig(new Date().getHours()), []);

  // Only trust profile if it matches the currently signed-in auth user (prevents stale flashes)
  const verifiedProfile = user && profile && profile.id === user.id ? profile : null;
  const readyToReveal = Boolean(verifiedProfile?.fullName) || profileTimedOut;

  const { firstName, fullName } = useMemo(() => {
    const metaName =
      typeof user?.user_metadata?.full_name === 'string'
        ? user.user_metadata.full_name
        : undefined;
    return formatDisplayNames(verifiedProfile?.fullName || metaName, user?.email);
  }, [verifiedProfile?.fullName, user?.user_metadata?.full_name, user?.email]);

  const roleLabel = useMemo(() => {
    if (!verifiedProfile) return '';
    if (verifiedProfile.role === 'Admin' || role === 'Admin') {
      return 'Administrator';
    }
    return verifiedProfile.staffCategory || 'Staff Member';
  }, [verifiedProfile, role]);

  const startExit = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setExiting(true);
    exitTimerRef.current = window.setTimeout(() => {
      onComplete();
    }, EXIT_DURATION_MS);
  }, [onComplete]);

  // Wait briefly for real profile data to arrive, never blocking past PROFILE_WAIT_CAP_MS
  useEffect(() => {
    if (readyToReveal) return;

    const fallbackTimer = window.setTimeout(() => {
      setProfileTimedOut(true);
    }, PROFILE_WAIT_CAP_MS);

    return () => window.clearTimeout(fallbackTimer);
  }, [readyToReveal]);

  // Start the exit countdown once reveal begins (and also protect against unmount leaks)
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        startExit();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
      }
    };
  }, [startExit]);

  useEffect(() => {
    if (!readyToReveal) return;

    const statusTimer = window.setTimeout(() => {
      setStatusText('Loading your dashboard...');
    }, 1150);

    const exitTimer = window.setTimeout(() => {
      startExit();
    }, HOLD_DURATION_MS);

    return () => {
      window.clearTimeout(statusTimer);
      window.clearTimeout(exitTimer);
    };
  }, [readyToReveal, startExit]);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={`${greeting.headline} ${firstName}`}
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[#041014] text-white select-none transition-all duration-[500ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
        exiting ? 'opacity-0 scale-[1.025] pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      {/* Unified Cinematic Background */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,#0c353d_0%,#061a20_44%,#041014_100%)]" />
      <div className="pointer-events-none absolute inset-0 gm-grid-overlay opacity-60" />

      {/* Time-of-Day Tinted Aurora Orbs */}
      <div
        className={`pointer-events-none gm-aurora-1 absolute -top-24 left-[10%] h-[26rem] w-[26rem] rounded-full blur-[115px] sm:h-[34rem] sm:w-[34rem] ${greeting.orbPrimary}`}
      />
      <div
        className={`pointer-events-none gm-aurora-2 absolute -bottom-24 right-[8%] h-[26rem] w-[26rem] rounded-full blur-[120px] sm:h-[34rem] sm:w-[34rem] ${greeting.orbSecondary}`}
      />

      {/* Floating Particles */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {PARTICLES.map((p, idx) => (
          <span
            key={idx}
            className="gm-particle absolute rounded-full bg-teal-200/60 shadow-[0_0_8px_rgba(94,234,212,0.75)]"
            style={
              {
                left: p.left,
                top: p.top,
                width: `${p.size}px`,
                height: `${p.size}px`,
                '--dur': p.dur,
                '--delay': p.delay,
              } as React.CSSProperties
            }
          />
        ))}
      </div>

      {/* Subtle Brand Logo Anchor at Top */}
      <div
        className="gm-fade-in absolute top-8 sm:top-10 left-1/2 -translate-x-1/2 opacity-85"
        style={{ '--delay': '0.1s' } as React.CSSProperties}
      >
        <img
          src={companyLogo}
          alt="Graphic Mahagedara"
          className="h-9 sm:h-11 w-auto object-contain brightness-0 invert opacity-85"
        />
      </div>

      {/* Main Personalized Greeting */}
      <div className="relative z-10 flex w-full max-w-4xl flex-col items-center px-6 text-center">
        {readyToReveal ? (
          <>
            {/* Time-of-day Pill Badge */}
            <div
              className="gm-text-rise mb-7 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-4 py-1.5 text-[11px] font-bold tracking-[0.22em] text-teal-100 uppercase backdrop-blur-md"
              style={{ '--delay': '0.05s' } as React.CSSProperties}
            >
              {greeting.icon}
              <span>{greeting.badge}</span>
            </div>

            {/* Greeting Headline */}
            <p
              className={`gm-text-rise text-sm sm:text-lg md:text-xl font-semibold tracking-[0.38em] uppercase ${greeting.accentText}`}
              style={{ '--delay': '0.14s' } as React.CSSProperties}
            >
              {greeting.headline}
            </p>

            {/* Massive Personalized Staff Name */}
            <h1
              className="gm-name-reveal mt-2 sm:mt-3 text-5xl sm:text-7xl md:text-8xl lg:text-[6.25rem] font-black tracking-[0.04em] uppercase leading-[1.02] text-transparent bg-clip-text bg-gradient-to-b from-white via-white to-teal-200 drop-shadow-[0_12px_40px_rgba(20,184,166,0.28)] break-words max-w-full"
              style={{ '--delay': '0.28s' } as React.CSSProperties}
            >
              {firstName}!
            </h1>

            {/* Expanding Accent Divider */}
            <div
              className="gm-line-expand my-6 sm:my-7 h-px w-24 sm:w-40 bg-gradient-to-r from-transparent via-teal-300/75 to-transparent"
              style={{ '--delay': '0.52s' } as React.CSSProperties}
            />

            {/* Secondary Welcome Lines */}
            <p
              className="gm-text-rise text-xs sm:text-sm md:text-base font-bold tracking-[0.36em] text-white/90 uppercase"
              style={{ '--delay': '0.62s' } as React.CSSProperties}
            >
              {greeting.secondaryLine}
            </p>

            <p
              className="gm-text-rise mt-2.5 max-w-md text-xs sm:text-sm md:text-base font-normal text-slate-300/90 leading-relaxed"
              style={{ '--delay': '0.78s' } as React.CSSProperties}
            >
              {greeting.subtitle}
            </p>

            {/* Verified Full Name & Role Badge */}
            <div
              className="gm-fade-in mt-7 inline-flex items-center gap-2.5 rounded-2xl border border-teal-300/20 bg-white/[0.05] px-4 py-2 text-xs text-slate-200 backdrop-blur-md"
              style={{ '--delay': '0.92s' } as React.CSSProperties}
            >
              <Sparkles className="w-3.5 h-3.5 text-teal-300 shrink-0" />
              <span className="font-bold text-white">{fullName}</span>
              {roleLabel && (
                <>
                  <span className="h-3 w-px bg-white/20" />
                  <span className="font-semibold text-teal-300">{roleLabel}</span>
                </>
              )}
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center gap-4">
            <div className="h-8 w-8 rounded-full border-2 border-teal-300/30 border-t-teal-300 animate-spin" />
            <p className="text-xs font-semibold tracking-[0.28em] text-teal-200/80 uppercase">
              Signing you in...
            </p>
          </div>
        )}
      </div>

      {/* Bottom Progress Indicator */}
      <div
        className="gm-fade-in absolute bottom-10 sm:bottom-12 left-1/2 flex w-64 sm:w-80 -translate-x-1/2 flex-col items-center gap-3 px-4"
        style={{ '--delay': '0.35s' } as React.CSSProperties}
      >
        <div className="relative h-[3px] w-full overflow-hidden rounded-full bg-white/10">
          {readyToReveal && (
            <div
              className={`gm-progress-bar relative h-full w-full overflow-hidden rounded-full bg-gradient-to-r shadow-[0_0_12px_rgba(94,234,212,0.7)] ${greeting.barGradient}`}
              style={{ '--dur': '2.4s' } as React.CSSProperties}
            >
              <div className="gm-progress-glint absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/80 to-transparent" />
            </div>
          )}
        </div>
        <div className="flex items-center gap-2 text-[11px] font-medium tracking-[0.2em] text-teal-200/75 uppercase">
          <span className="h-1.5 w-1.5 rounded-full bg-teal-300 animate-pulse" />
          <span>{statusText}</span>
        </div>
      </div>

      {/* Subtle Skip Control */}
      <button
        type="button"
        onClick={startExit}
        className="gm-fade-in fixed bottom-5 right-5 sm:bottom-7 sm:right-7 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-[11px] font-semibold tracking-wider text-slate-300/80 uppercase backdrop-blur-md transition-colors hover:border-teal-300/40 hover:bg-white/10 hover:text-white cursor-pointer"
        style={{ '--delay': '0.7s' } as React.CSSProperties}
      >
        Skip →
      </button>
    </div>
  );
};
