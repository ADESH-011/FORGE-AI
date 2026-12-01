'use client';

import { useEffect, useRef, useState } from 'react';

export interface ClarionBotFigureProps {
  variant?: 'editorial' | 'compact';
  label?: string;
  decorative?: boolean;
  className?: string;
}

/**
 * Tactile editorial Wayfinder Bot illustration in Clarion's espresso, umber,
 * warm ivory, deep indigo, and saffron palette. Tracks pointer subtly unless
 * prefers-reduced-motion is active.
 */
export default function ClarionBotFigure({
  variant = 'editorial',
  label = 'Clarion Wayfinder assistant',
  decorative = false,
  className = '',
}: ClarionBotFigureProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [gaze, setGaze] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reduced.matches) return;

    let frame = 0;
    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const el = rootRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dx = Math.max(-1, Math.min(1, (event.clientX - cx) / 260));
        const dy = Math.max(-1, Math.min(1, (event.clientY - cy) / 220));
        setGaze({ x: Number((dx * 3.2).toFixed(2)), y: Number((dy * 2.2).toFixed(2)) });
      });
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  const isCompact = variant === 'compact';

  return (
    <div
      ref={rootRef}
      className={`cl-bot-figure ${isCompact ? 'cl-bot-compact' : 'cl-bot-editorial'} ${className}`.trim()}
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : label}
      aria-hidden={decorative ? true : undefined}
    >
      <svg
        viewBox="0 0 160 176"
        width={isCompact ? 58 : 136}
        height={isCompact ? 64 : 150}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="cl-bot-svg"
      >
        <defs>
          <linearGradient id="clBotChassis" x1="28" y1="36" x2="132" y2="154" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#2A1D12" />
            <stop offset="55%" stopColor="#1F150C" />
            <stop offset="100%" stopColor="#0C0805" />
          </linearGradient>
          <linearGradient id="clBotUmber" x1="36" y1="40" x2="124" y2="146" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#563C1D" />
            <stop offset="100%" stopColor="#412D15" />
          </linearGradient>
          <linearGradient id="clBotIvory" x1="42" y1="54" x2="118" y2="92" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#EFEAD8" />
            <stop offset="100%" stopColor="#E1DCC9" />
          </linearGradient>
        </defs>

        {/* Ground shadow plate */}
        <ellipse cx="80" cy="164" rx="44" ry="6" fill="#000000" fillOpacity="0.22" />

        {/* Astrolabe compass finial */}
        <line x1="80" y1="38" x2="80" y2="20" stroke="#412D15" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="80" cy="16" r="9" fill="#1F150C" stroke="#C98427" strokeWidth="2.2" />
        <path
          d="M80 9.5L82.6 16L80 22.5L77.4 16L80 9.5Z"
          fill="#C98427"
          className="cl-bot-needle"
        />

        {/* Side ear dials */}
        <rect x="20" y="59" width="12" height="24" rx="5" fill="url(#clBotUmber)" stroke="#1F150C" strokeWidth="2" />
        <rect x="128" y="59" width="12" height="24" rx="5" fill="url(#clBotUmber)" stroke="#1F150C" strokeWidth="2" />
        <circle cx="26" cy="71" r="2.5" fill="#E1DCC9" />
        <circle cx="134" cy="71" r="2.5" fill="#E1DCC9" />

        {/* Head casing */}
        <rect
          x="32"
          y="38"
          width="96"
          height="62"
          rx="18"
          fill="url(#clBotChassis)"
          stroke="#412D15"
          strokeWidth="2.5"
        />

        {/* Warm ivory dial faceplate */}
        <rect
          x="42"
          y="48"
          width="76"
          height="38"
          rx="11"
          fill="url(#clBotIvory)"
          stroke="#412D15"
          strokeWidth="1.5"
        />

        {/* Indigo meridian hairline across faceplate */}
        <path d="M46 67H114" stroke="#2B326B" strokeOpacity="0.18" strokeWidth="1.2" strokeDasharray="3 3" />

        {/* Left & Right articulated eyes */}
        <g transform={`translate(${gaze.x} ${gaze.y})`}>
          <circle cx="62" cy="66" r="8.5" fill="#1F150C" />
          <circle cx="62" cy="66" r="5" fill="#2B326B" />
          <circle cx="64.2" cy="63.8" r="2.1" fill="#E1DCC9" />

          <circle cx="98" cy="66" r="8.5" fill="#1F150C" />
          <circle cx="98" cy="66" r="5" fill="#2B326B" />
          <circle cx="100.2" cy="63.8" r="2.1" fill="#E1DCC9" />
        </g>

        {/* Polite saffron status arc / smile */}
        <path
          d="M72 78.5C75.5 81 84.5 81 88 78.5"
          stroke="#C98427"
          strokeWidth="2.4"
          strokeLinecap="round"
        />

        {/* Collar neck joint */}
        <rect x="64" y="99" width="32" height="9" rx="3" fill="#412D15" />

        {/* Torso satchell / brass transit body */}
        <rect
          x="42"
          y="107"
          width="76"
          height="46"
          rx="14"
          fill="url(#clBotChassis)"
          stroke="#412D15"
          strokeWidth="2.5"
        />

        {/* Route ticket badge on chest */}
        <rect x="52" y="116" width="56" height="28" rx="6" fill="#E1DCC9" />
        <circle cx="61" cy="130" r="3.5" fill="#2B326B" />
        <path d="M64.5 130H89.5" stroke="#2B326B" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="95" cy="130" r="3.5" fill="#C98427" />
        <path d="M58 122H82" stroke="#412D15" strokeOpacity="0.45" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M58 138H74" stroke="#412D15" strokeOpacity="0.35" strokeWidth="1.6" strokeLinecap="round" />

        {/* Side gesturing arms holding a folded timetable */}
        <path
          d="M42 121C30 121 25 131 29 140"
          stroke="#412D15"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <path
          d="M118 121C130 121 135 129 131 138"
          stroke="#412D15"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <circle cx="29" cy="141" r="4.5" fill="#C98427" />
        <circle cx="131" cy="139" r="4.5" fill="#E1DCC9" stroke="#1F150C" strokeWidth="2" />

        {/* Base plinth feet */}
        <rect x="53" y="152" width="18" height="9" rx="4.5" fill="#1F150C" stroke="#412D15" strokeWidth="1.5" />
        <rect x="89" y="152" width="18" height="9" rx="4.5" fill="#1F150C" stroke="#412D15" strokeWidth="1.5" />
      </svg>
      {!isCompact && (
        <div className="cl-bot-tag" aria-hidden="true">
          <span className="cl-bot-dot" />
          <span>Wayfinder Desk · EN / Hinglish</span>
        </div>
      )}
    </div>
  );
}
