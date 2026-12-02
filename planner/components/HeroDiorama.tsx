'use client';

import { MapPin } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { FLEET_MODES, MODE_MEDIA } from '../lib/mode-media';
import type { Mode } from '../lib/planner';

interface HeroDioramaProps {
  corridor?: 'delhi-local' | 'noida-jaipur';
}

/**
 * Interactive tactile 3D diorama for the Clarion hero stage.
 * Layers city photography, a Deep Indigo/Saffron route plaque, and a
 * floating handcrafted papercraft vehicle model (Auto, Car, Bike, Train, Plane).
 */
export default function HeroDiorama({ corridor = 'delhi-local' }: HeroDioramaProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [heroMode, setHeroMode] = useState<Mode>(corridor === 'noida-jaipur' ? 'rail' : 'auto');
  const isJaipur = corridor === 'noida-jaipur';

  useEffect(() => {
    setHeroMode(corridor === 'noida-jaipur' ? 'rail' : 'auto');
  }, [corridor]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reduced.matches) return;

    let frame = 0;
    let nextX = 0;
    let nextY = 0;

    const commit = () => {
      frame = 0;
      const el = stageRef.current;
      if (!el) return;
      el.style.setProperty('--rx', `${(-nextY * 4.5).toFixed(2)}deg`);
      el.style.setProperty('--ry', `${(nextX * 5.5).toFixed(2)}deg`);
      el.style.setProperty('--px', `${(nextX * 10).toFixed(1)}px`);
      el.style.setProperty('--py', `${(nextY * 8).toFixed(1)}px`);
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      const el = stageRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const relX = (event.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
      const relY = (event.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
      nextX = Math.max(-1, Math.min(1, relX));
      nextY = Math.max(-1, Math.min(1, relY));
      if (!frame) frame = window.requestAnimationFrame(commit);
    };

    const onPointerLeave = () => {
      nextX = 0;
      nextY = 0;
      if (!frame) frame = window.requestAnimationFrame(commit);
    };

    const el = stageRef.current;
    el?.addEventListener('pointermove', onPointerMove, { passive: true });
    el?.addEventListener('pointerleave', onPointerLeave, { passive: true });
    return () => {
      el?.removeEventListener('pointermove', onPointerMove);
      el?.removeEventListener('pointerleave', onPointerLeave);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  const media = MODE_MEDIA[heroMode];

  return (
    <figure className="cl-hero-figure" aria-label={`Illustrated 3D ${isJaipur ? 'Noida to Jaipur' : 'Delhi'} route diorama`}>
      <div ref={stageRef} className="cl-diorama-stage">
        <div className="cl-diorama-card">
          <div className="cl-photo-mount">
            <img
              className="cl-city-photo"
              src={isJaipur ? '/images/jaipur.jpg' : '/images/delhi.jpg'}
              alt={isJaipur ? 'Morning light over Hawa Mahal in Jaipur' : 'Morning light over India Gate in New Delhi'}
              fetchPriority="high"
            />
            <div className="cl-photo-tint" aria-hidden="true" />
            <svg
              className="cl-route-spline"
              viewBox="0 0 420 260"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <path
                d="M52 204C118 192 152 142 222 128C284 116 322 78 368 58"
                stroke="#2B326B"
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeDasharray="8 7"
                className="cl-spline-dash"
              />
              <circle cx="52" cy="204" r="7.5" fill="#E1DCC9" stroke="#2B326B" strokeWidth="3" />
              <circle cx="368" cy="58" r="8" fill="#C98427" stroke="#1F150C" strokeWidth="2.5" />
            </svg>
          </div>

          <div className="cl-route-plaque" aria-hidden="true">
            <div className="cl-plaque-row">
              <span className="cl-plaque-dot cl-dot-indigo" />
              <span className="cl-plaque-stop">{isJaipur ? 'Noida Sector 62' : 'NDLS · Ajmeri Gate'}</span>
              <span className="cl-plaque-time cl-num">{isJaipur ? '09:12' : '09:05'}</span>
            </div>
            <div className="cl-plaque-rail" />
            <div className="cl-plaque-row">
              <span className="cl-plaque-dot cl-dot-saffron" />
              <span className="cl-plaque-stop">{isJaipur ? 'C-Scheme, Jaipur' : 'Habitat Centre · Gate 3'}</span>
              <span className="cl-plaque-time cl-num">{isJaipur ? '13:40' : '09:28'}</span>
            </div>
            <div className="cl-plaque-meta">
              <span className="cl-plaque-mode">{media.shortLabel} preview</span>
              <span className="cl-plaque-fare cl-num">{media.sampleSummary}</span>
            </div>
          </div>

          <img
            key={heroMode}
            className="cl-paper-auto cl-paper-vehicle"
            src={media.src}
            alt={media.alt}
            width={150}
            height={110}
          />
        </div>
      </div>

      {/* Interactive papercraft fleet switcher */}
      <div className="cl-fleet-dock" role="group" aria-label="Preview transport mode miniature">
        {FLEET_MODES.map(mode => {
          const item = MODE_MEDIA[mode];
          const active = heroMode === mode;
          return (
            <button
              key={mode}
              type="button"
              aria-pressed={active}
              className={`cl-fleet-btn ${active ? 'is-active' : ''}`}
              onClick={() => setHeroMode(mode)}
            >
              <img src={item.src} alt="" width={28} height={22} />
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
      </div>

      <figcaption className="cl-hero-caption">
        <span>
          <MapPin size={13} aria-hidden="true" />
          {isJaipur ? 'Noida Sector 62 → Jaipur corridor' : 'India Gate, New Delhi — sample corridor'}
        </span>
        <span className="cl-caption-note">
          {isJaipur ? 'Editorial study created for Clarion' : 'Photo: Sachin Ghai (CC BY-SA 4.0)'}
        </span>
      </figcaption>
    </figure>
  );
}
