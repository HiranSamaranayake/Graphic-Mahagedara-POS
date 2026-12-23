import React, { useState, useEffect, useRef, useCallback } from 'react';
import companyLogo from '../../assets/company-logo.png';

export interface CompanyWelcomeOverlayProps {
  onComplete: () => void;
}

const PARTICLES = [
  { left: '8%', top: '72%', size: 3, dur: '6.4s', delay: '0.2s' },
  { left: '16%', top: '28%', size: 2, dur: '7.2s', delay: '0.9s' },
  { left: '24%', top: '80%', size: 4, dur: '5.8s', delay: '0.4s' },
  { left: '33%', top: '18%', size: 2.5, dur: '6.8s', delay: '1.2s' },
  { left: '42%', top: '86%', size: 3, dur: '7.6s', delay: '0.1s' },
  { left: '54%', top: '14%', size: 2, dur: '6.2s', delay: '0.7s' },
  { left: '65%', top: '78%', size: 3.5, dur: '7s', delay: '1.4s' },
  { left: '74%', top: '24%', size: 2.5, dur: '5.9s', delay: '0.5s' },
  { left: '83%', top: '68%', size: 3, dur: '6.6s', delay: '1.0s' },
  { left: '91%', top: '34%', size: 2, dur: '7.4s', delay: '0.3s' },
  { left: '12%', top: '52%', size: 2, dur: '8s', delay: '1.1s' },
  { left: '88%', top: '55%', size: 2.5, dur: '6.5s', delay: '0.8s' },
];

const HOLD_DURATION_MS = 2850;
const EXIT_DURATION_MS = 550;

export const CompanyWelcomeOverlay: React.FC<CompanyWelcomeOverlayProps> = ({
  onComplete,
}) => {
  const [exiting, setExiting] = useState(false);
  const [statusText, setStatusText] = useState('Initializing system...');
  const finishedRef = useRef(false);
  const exitTimerRef = useRef<number | null>(null);

  const startExit = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setExiting(true);
    exitTimerRef.current = window.setTimeout(() => {
      onComplete();
    }, EXIT_DURATION_MS);
  }, [onComplete]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const statusTimer1 = window.setTimeout(() => {
      setStatusText('Preparing workspace...');
    }, 1050);

    const statusTimer2 = window.setTimeout(() => {
      setStatusText('Ready');
    }, 2200);

    const mainTimer = window.setTimeout(() => {
      startExit();
    }, HOLD_DURATION_MS);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        startExit();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.clearTimeout(statusTimer1);
      window.clearTimeout(statusTimer2);
      window.clearTimeout(mainTimer);
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
      }
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [startExit]);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Welcome to Graphic Mahagedara Management System"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[#041014] text-white select-none transition-all duration-[550ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
        exiting ? 'opacity-0 scale-[1.03] pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      {/* Atmospheric Layered Background */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,#0c353d_0%,#06191f_42%,#041014_100%)]" />
      <div className="pointer-events-none absolute inset-0 gm-grid-overlay opacity-70" />

      {/* Drifting Aurora Glow Orbs */}
      <div className="pointer-events-none gm-aurora-1 absolute -top-24 -left-24 h-[28rem] w-[28rem] rounded-full bg-teal-500/25 blur-[110px] sm:h-[36rem] sm:w-[36rem]" />
      <div className="pointer-events-none gm-aurora-2 absolute -bottom-28 -right-24 h-[28rem] w-[28rem] rounded-full bg-cyan-400/20 blur-[120px] sm:h-[36rem] sm:w-[36rem]" />
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[22rem] w-[42rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-teal-400/10 blur-[100px]" />

      {/* Subtle Floating Particles */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {PARTICLES.map((p, idx) => (
          <span
            key={idx}
            className="gm-particle absolute rounded-full bg-teal-200/70 shadow-[0_0_8px_rgba(94,234,212,0.8)]"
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

      {/* Center Content Stage */}
      <div className="relative z-10 flex w-full max-w-4xl flex-col items-center px-6 text-center">
        {/* Logo Stage with Animated Glowing Ring & Light Sweep */}
        <div className="gm-logo-reveal relative mb-9 sm:mb-11">
          {/* Outer Soft Pulse Halo */}
          <div className="gm-ring-pulse pointer-events-none absolute -inset-4 rounded-3xl bg-gradient-to-r from-teal-400/25 via-cyan-300/20 to-teal-500/25 blur-xl" />

          {/* Animated Conic Border Frame */}
          <div className="relative rounded-3xl p-[1px] overflow-hidden shadow-[0_0_60px_rgba(20,184,166,0.22)]">
            <div
              className="gm-ring-spin pointer-events-none absolute -inset-[120%]"
              style={{
                background:
                  'conic-gradient(from 0deg, transparent 0deg, transparent 220deg, rgba(94,234,212,0.95) 285deg, rgba(34,211,238,0.8) 320deg, transparent 360deg)',
              }}
            />

            {/* Frosted Glass Plaque */}
            <div className="relative overflow-hidden rounded-[23px] bg-gradient-to-b from-white/[0.11] to-white/[0.04] px-8 py-6 sm:px-12 sm:py-7 backdrop-blur-xl border border-white/10">
              {/* Sweeping Light Beam */}
              <div className="gm-light-sweep pointer-events-none absolute inset-y-0 w-24 bg-gradient-to-r from-transparent via-white/35 to-transparent" />

              <img
                src={companyLogo}
                alt="Graphic Mahagedara"
                className="relative z-10 h-16 sm:h-20 md:h-24 w-auto object-contain brightness-0 invert drop-shadow-[0_0_18px_rgba(94,234,212,0.35)]"
              />
            </div>
          </div>
        </div>

        {/* Expanding Divider Line */}
        <div
          className="gm-line-expand mb-6 h-px w-24 sm:w-36 bg-gradient-to-r from-transparent via-teal-300/80 to-transparent"
          style={{ '--delay': '0.32s' } as React.CSSProperties}
        />

        {/* Staggered Welcome Typography */}
        <p
          className="gm-text-rise text-xs sm:text-sm md:text-base font-semibold tracking-[0.42em] text-teal-300 uppercase"
          style={{ '--delay': '0.38s' } as React.CSSProperties}
        >
          WELCOME TO
        </p>

        <h1 className="gm-shimmer-brand mt-3 text-3xl sm:text-5xl md:text-6xl lg:text-7xl font-black tracking-[0.06em] uppercase leading-[1.08] drop-shadow-[0_8px_32px_rgba(20,184,166,0.22)]">
          GRAPHIC MAHAGEDARA
        </h1>

        <p
          className="gm-text-rise mt-3 sm:mt-4 text-xs sm:text-base md:text-lg font-medium tracking-[0.38em] text-slate-300/90 uppercase"
          style={{ '--delay': '0.72s' } as React.CSSProperties}
        >
          MANAGEMENT SYSTEM
        </p>

        {/* Bottom Accent Line */}
        <div
          className="gm-line-expand mt-7 h-px w-32 sm:w-48 bg-gradient-to-r from-transparent via-cyan-300/45 to-transparent"
          style={{ '--delay': '0.88s' } as React.CSSProperties}
        />
      </div>

      {/* Bottom Premium Progress Indicator */}
      <div
        className="gm-fade-in absolute bottom-10 sm:bottom-12 left-1/2 flex w-64 sm:w-80 -translate-x-1/2 flex-col items-center gap-3 px-4"
        style={{ '--delay': '0.45s' } as React.CSSProperties}
      >
        <div className="relative h-[3px] w-full overflow-hidden rounded-full bg-white/10">
          <div
            className="gm-progress-bar relative h-full w-full overflow-hidden rounded-full bg-gradient-to-r from-teal-400 via-cyan-300 to-teal-300 shadow-[0_0_12px_rgba(94,234,212,0.75)]"
            style={{ '--dur': '2.55s' } as React.CSSProperties}
          >
            <div className="gm-progress-glint absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/80 to-transparent" />
          </div>
        </div>
        <div className="flex items-center gap-2 text-[11px] font-medium tracking-[0.22em] text-teal-200/75 uppercase">
          <span className="h-1.5 w-1.5 rounded-full bg-teal-300 animate-pulse" />
          <span>{statusText}</span>
        </div>
      </div>

      {/* Subtle Skip Control */}
      <button
        type="button"
        onClick={startExit}
        className="gm-fade-in fixed bottom-5 right-5 sm:bottom-7 sm:right-7 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-[11px] font-semibold tracking-wider text-slate-300/80 uppercase backdrop-blur-md transition-colors hover:border-teal-300/40 hover:bg-white/10 hover:text-white cursor-pointer"
        style={{ '--delay': '0.9s' } as React.CSSProperties}
      >
        Skip →
      </button>
    </div>
  );
};
