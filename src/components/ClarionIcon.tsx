import React from 'react';

interface ClarionIconProps {
  className?: string;
  size?: number;
}

/**
 * Clarion brand emblem featuring acoustic coral-wave arcs inside a crisp geometric badge.
 */
export const ClarionIcon: React.FC<ClarionIconProps> = ({ className = 'w-6 h-6', size = 24 }) => {
  return (
    <div className={`relative flex items-center justify-center ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full drop-shadow-[0_0_14px_rgba(255,90,78,0.45)]"
      >
        <defs>
          <linearGradient id="clarionCoralGrad" x1="6" y1="6" x2="42" y2="42" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FF7A70" />
            <stop offset="0.55" stopColor="#FF5A4E" />
            <stop offset="1" stopColor="#D93D32" />
          </linearGradient>
          <linearGradient id="clarionSurfaceGrad" x1="8" y1="4" x2="40" y2="44" gradientUnits="userSpaceOnUse">
            <stop stopColor="#1D2740" />
            <stop offset="1" stopColor="#141B2D" />
          </linearGradient>
        </defs>

        {/* Rounded Squircle Ink Navy Badge with Pearl Hairline */}
        <rect
          x="3"
          y="3"
          width="42"
          height="42"
          rx="13"
          fill="url(#clarionSurfaceGrad)"
          stroke="#F4F1EA"
          strokeOpacity="0.18"
          strokeWidth="1.5"
        />

        {/* Crisp Three-Wave Resonance Mark in Electric Coral + Pearl White */}
        <path
          d="M14 19.5C17.2 16.5 21.3 15 24 15C26.7 15 30.8 16.5 34 19.5"
          stroke="url(#clarionCoralGrad)"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <path
          d="M12 25.5C15.8 22 20.4 20.5 24 20.5C27.6 20.5 32.2 22 36 25.5"
          stroke="#FF5A4E"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M16 31.5C18.6 29.2 21.5 28 24 28C26.5 28 29.4 29.2 32 31.5"
          stroke="#F4F1EA"
          strokeWidth="2.6"
          strokeLinecap="round"
        />

        {/* Luminous Core Beacon */}
        <circle cx="24" cy="36" r="2.1" fill="#FF5A4E" />
      </svg>
    </div>
  );
};
