'use client';

import { ChevronLeft, ChevronRight, MapPin, Pause, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { HERO_SCENES } from '../lib/hero-scenes';
import { FLEET_MODES, MODE_MEDIA } from '../lib/mode-media';
import type { Mode } from '../lib/planner';

interface HeroDioramaProps {
  corridor?: 'delhi-local' | 'noida-jaipur';
}

const SLIDE_INTERVAL_MS = 3800;

/**
 * Interactive tactile 3D diorama for the Clarion hero stage.
 * Crossfades across 8 Indian morning-dawn corridor photographs one by one,
 * paired with a Deep Indigo/Saffron route plaque and floating papercraft vehicle.
 */
export default function HeroDiorama({ corridor = 'delhi-local' }: HeroDioramaProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [heroMode, setHeroMode] = useState<Mode>(corridor === 'noida-jaipur' ? 'rail' : 'auto');
  const [sceneIndex, setSceneIndex] = useState<number>(corridor === 'noida-jaipur' ? 1 : 0);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [cycleSeed, setCycleSeed] = useState<number>(0);

  useEffect(() => {
    setHeroMode(corridor === 'noida-jaipur' ? 'rail' : 'auto');
    setSceneIndex(corridor === 'noida-jaipur' ? 1 : 0);
    setCycleSeed(seed => seed + 1);
  }, [corridor]);

  useEffect(() => {
    if (!isPlaying || typeof window === 'undefined') return;

    const timer = window.setInterval(() => {
      setSceneIndex(prev => (prev + 1) % HERO_SCENES.length);
    }, SLIDE_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [isPlaying, cycleSeed]);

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

  const selectScene = (index: number) => {
    const normalized = ((index % HERO_SCENES.length) + HERO_SCENES.length) % HERO_SCENES.length;
    setSceneIndex(normalized);
    setCycleSeed(seed => seed + 1);
  };

  const activeScene = HERO_SCENES[sceneIndex] ?? HERO_SCENES[0];
  const media = MODE_MEDIA[heroMode];
  const counterLabel = `${String(sceneIndex + 1).padStart(2, '0')} / ${String(HERO_SCENES.length).padStart(2, '0')}`;

  return (
    <figure className="cl-hero-figure" aria-label={`Illustrated 3D ${activeScene.city} route diorama`}>
      <div ref={stageRef} className="cl-diorama-stage">
        <div className="cl-diorama-card">
          <div className="cl-photo-mount">
            {HERO_SCENES.map((scene, idx) => {
              const active = idx === sceneIndex;
              return (
                <img
                  key={scene.id}
                  className={`cl-city-photo ${active ? 'is-active' : ''}`}
                  src={scene.src}
                  alt={scene.alt}
                  aria-hidden={!active}
                  loading="eager"
                  fetchPriority={idx === 0 ? 'high' : 'auto'}
                />
              );
            })}
            <div className="cl-photo-tint" aria-hidden="true" />
            <div className="cl-scene-badge" aria-live="polite">
              <span className="cl-scene-num cl-num">{counterLabel}</span>
              <span className="cl-scene-sep" aria-hidden="true">·</span>
              <span>{activeScene.city}</span>
            </div>
            <svg
              className="cl-route-spline"
              viewBox="0 0 420 260"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <path
                d="M52 204C118 192 152 142 222 128C284 116 322 78 368 58"
                stroke="#233B57"
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeDasharray="8 7"
                className="cl-spline-dash"
              />
              <circle cx="52" cy="204" r="7.5" fill="#FBF3D1" stroke="#233B57" strokeWidth="3" />
              <circle cx="368" cy="58" r="8" fill="#9E471E" stroke="#141310" strokeWidth="2.5" />
            </svg>
          </div>

          <div className="cl-route-plaque" aria-hidden="true">
            <div className="cl-plaque-row">
              <span className="cl-plaque-dot cl-dot-indigo" />
              <span className="cl-plaque-stop">{activeScene.origin}</span>
              <span className="cl-plaque-time cl-num">{activeScene.originTime}</span>
            </div>
            <div className="cl-plaque-rail" />
            <div className="cl-plaque-row">
              <span className="cl-plaque-dot cl-dot-saffron" />
              <span className="cl-plaque-stop">{activeScene.destination}</span>
              <span className="cl-plaque-time cl-num">{activeScene.destinationTime}</span>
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

      {/* Corridor photography switcher */}
      <div className="cl-scene-switcher" aria-label="Indian dawn corridor photography reel">
        <div className="cl-scene-controls">
          <button
            type="button"
            className="cl-scene-nav"
            aria-label="Previous corridor scene"
            onClick={() => selectScene(sceneIndex - 1)}
          >
            <ChevronLeft size={14} aria-hidden="true" />
          </button>

          <div className="cl-scene-dots" role="tablist" aria-label="Choose city scene">
            {HERO_SCENES.map((scene, idx) => {
              const active = idx === sceneIndex;
              return (
                <button
                  key={scene.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`${idx + 1} of ${HERO_SCENES.length}: ${scene.landmark}, ${scene.city}`}
                  title={`${scene.landmark}, ${scene.city}`}
                  className={`cl-scene-dot ${active ? 'is-active' : ''} ${active && isPlaying ? 'is-playing' : ''}`}
                  onClick={() => selectScene(idx)}
                >
                  {active && <span key={`${sceneIndex}-${cycleSeed}-${isPlaying}`} className="cl-scene-dot-fill" />}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            className="cl-scene-nav"
            aria-label="Next corridor scene"
            onClick={() => selectScene(sceneIndex + 1)}
          >
            <ChevronRight size={14} aria-hidden="true" />
          </button>

          <button
            type="button"
            className="cl-scene-nav"
            aria-pressed={!isPlaying}
            aria-label={isPlaying ? 'Pause scene reel' : 'Play scene reel'}
            title={isPlaying ? 'Pause automatic switching' : 'Resume automatic switching'}
            onClick={() => setIsPlaying(p => !p)}
          >
            {isPlaying ? <Pause size={12} aria-hidden="true" /> : <Play size={12} aria-hidden="true" />}
          </button>
        </div>

        <span className="cl-scene-landmark">{activeScene.landmark}</span>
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
          {activeScene.caption}
        </span>
        <span className="cl-caption-note">{activeScene.credit}</span>
      </figcaption>
    </figure>
  );
}
