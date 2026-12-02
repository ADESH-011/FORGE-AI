'use client';

import { ArrowRight, Compass, Sparkles } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { parseTrip } from '../lib/parse-trip';
import {
  DESTINATION,
  JAIPUR_DESTINATION,
  JAIPUR_ORIGIN,
  jaipurSampleTrip,
  ORIGIN,
  type FirstMileMode,
  type TripInput,
} from '../lib/planner';
import ClarionBotFigure from './ClarionBotFigure';
import HeroDiorama from './HeroDiorama';
import './home.css';

interface HomeProps {
  initialTrip: TripInput;
  onDraftChange: (trip: TripInput) => void;
  focusForm: boolean;
  onSearch: (trip: TripInput) => void;
  busy: boolean;
  error: string | null;
  onOpenGuide?: () => void;
}

const SAMPLE_PROMPTS = [
  '2 passengers, 1 bag, arrive by 09:35',
  'Noida Sector 62 to C-Scheme, Jaipur at 09:00 for 2 passengers',
  'Step-free pickup from Ajmeri Gate at 09:15',
];

export default function Home({
  initialTrip,
  onDraftChange,
  focusForm,
  onSearch,
  busy,
  error,
  onOpenGuide,
}: HomeProps) {
  const [trip, setTrip] = useState<TripInput>(initialTrip);
  const [inputMode, setInputMode] = useState<'fields' | 'sentence'>('fields');
  const [sentence, setSentence] = useState('');
  const [parseMessage, setParseMessage] = useState<string | null>(null);
  const fromRef = useRef<HTMLInputElement | null>(null);
  const baseId = useId();

  useEffect(() => {
    setTrip(initialTrip);
  }, [initialTrip]);

  useEffect(() => {
    if (focusForm) {
      fromRef.current?.focus();
    }
  }, [focusForm]);

  const isIntercity =
    trip.from.toLowerCase().includes('noida') && trip.to.toLowerCase().includes('jaipur');

  function updateTrip(patch: Partial<TripInput>) {
    const next = { ...trip, ...patch };
    setTrip(next);
    onDraftChange(next);
  }

  function submitFields(event: React.FormEvent) {
    event.preventDefault();
    setParseMessage(null);
    onSearch(trip);
  }

  function submitSentence(event: React.FormEvent) {
    event.preventDefault();
    const parsed = parseTrip(sentence, trip);
    if (!parsed.understood) {
      setParseMessage(parsed.message);
      return;
    }
    setParseMessage(null);
    setTrip(parsed.trip);
    onDraftChange(parsed.trip);
    onSearch(parsed.trip);
  }

  function loadDelhiSample() {
    const seeded: TripInput = {
      ...trip,
      from: ORIGIN,
      to: DESTINATION,
      startTime: '09:00',
      timeMode: 'depart-by',
      timeLimit: null,
      passengers: 1,
      bags: 0,
      budget: null,
      stepFree: false,
      priority: 'best',
      lastMileQuote: 'known',
    };
    setParseMessage(null);
    setTrip(seeded);
    onDraftChange(seeded);
  }

  function loadJaipurSample() {
    const seeded = jaipurSampleTrip(trip.date);
    setParseMessage(null);
    setTrip(seeded);
    onDraftChange(seeded);
  }

  return (
    <div className="cl-page-home">
      {/* Dark Pitch Black & Espresso Editorial Hero Band */}
      <section className="cl-hero-band" aria-labelledby="cl-hero-heading">
        <div className="cl-hero-grid">
          <div className="cl-hero-copy">
            <div className="cl-edition">
              <span className="cl-edition-mark" aria-hidden="true" />
              <span>India Door-to-Door Travel Publication · Demo Mode</span>
            </div>

            <h1 id="cl-hero-heading" className="cl-hero-title">
              Best way from <em>this door</em> to that.
            </h1>

            <p className="cl-hero-lead">
              Compare trains, flights, cabs, auto-rickshaws and bike taxis across pickup wait, station buffers and total door-to-door fare before stepping out.
            </p>

            <div className="cl-hero-helpers">
              <div className="cl-bot-card">
                <ClarionBotFigure variant="compact" />
                <div className="cl-bot-card-copy">
                  <strong>Clarion Wayfinder</strong>
                  <span>Ask &ldquo;What if my friend joins?&rdquo; in English or Hinglish.</span>
                  {onOpenGuide && (
                    <button type="button" className="cl-bot-link" onClick={onOpenGuide}>
                      Open Wayfinder assistant
                    </button>
                  )}
                </div>
              </div>

              <div className="cl-seed-row">
                <button
                  type="button"
                  className={`cl-seed-pill ${!isIntercity ? 'is-selected-seed' : ''}`}
                  onClick={loadDelhiSample}
                >
                  <Compass size={15} aria-hidden="true" />
                  <span>Delhi NCR (1 pax): Ajmeri Gate → Habitat Centre</span>
                </button>
                <button
                  type="button"
                  className={`cl-seed-pill ${isIntercity ? 'is-selected-seed' : ''}`}
                  onClick={loadJaipurSample}
                >
                  <Compass size={15} aria-hidden="true" />
                  <span>Intercity (2 pax): {JAIPUR_ORIGIN} → {JAIPUR_DESTINATION}</span>
                </button>
              </div>
            </div>
          </div>

          <HeroDiorama corridor={isIntercity ? 'noida-jaipur' : 'delhi-local'} />
        </div>
      </section>

      {/* Warm Ivory Trip Form Desk */}
      <section id="trip-desk" className="cl-desk-section" aria-labelledby="cl-desk-title">
        <div className="cl-desk-card">
          <div className="cl-desk-header">
            <div>
              <span className="cl-desk-kicker">
                {isIntercity ? 'INTERCITY MULTI-LEG DEMO · NOIDA → JAIPUR' : 'LOCAL DEMO PLANNER · ASIA/KOLKATA (IST)'}
              </span>
              <h2 id="cl-desk-title">Plan your door-to-door trip</h2>
            </div>

            <div className="cl-mode-switch" role="tablist" aria-label="Input style">
              <button
                type="button"
                role="tab"
                aria-selected={inputMode === 'fields'}
                className={inputMode === 'fields' ? 'is-active' : ''}
                onClick={() => {
                  setInputMode('fields');
                  setParseMessage(null);
                }}
              >
                Trip fields
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={inputMode === 'sentence'}
                className={inputMode === 'sentence' ? 'is-active' : ''}
                onClick={() => setInputMode('sentence')}
              >
                Plain language
              </button>
            </div>
          </div>

          {inputMode === 'sentence' ? (
            <form className="cl-sentence-form" onSubmit={submitSentence}>
              <label htmlFor={`${baseId}-sentence`} className="cl-field-label">
                Describe your trip in English or Hinglish
              </label>
              <textarea
                id={`${baseId}-sentence`}
                rows={3}
                value={sentence}
                onChange={event => setSentence(event.target.value)}
                placeholder="e.g. From Noida Sector 62 to C-Scheme, Jaipur at 09:00 for 2 passengers"
              />
              <div className="cl-prompt-chips" aria-label="Sample plain-language inputs">
                {SAMPLE_PROMPTS.map(example => (
                  <button
                    key={example}
                    type="button"
                    onClick={() => {
                      setSentence(example);
                      setParseMessage(null);
                    }}
                  >
                    <Sparkles size={12} aria-hidden="true" />
                    <span>{example}</span>
                  </button>
                ))}
              </div>
              {parseMessage && (
                <p className="cl-form-error" role="alert">
                  {parseMessage}
                </p>
              )}
              {error && (
                <p className="cl-form-error" role="alert">
                  {error}
                </p>
              )}
              <div className="cl-submit-row">
                <span className="cl-sample-note">Demo fares & sandbox routes · Uber kept outside comparisons</span>
                <button type="submit" className="cl-submit-btn" disabled={busy}>
                  <span>{busy ? 'Comparing routes…' : 'Compare journeys'}</span>
                  <ArrowRight size={17} aria-hidden="true" />
                </button>
              </div>
            </form>
          ) : (
            <form className="cl-fields-form" onSubmit={submitFields}>
              <div className="cl-endpoint-row">
                <div className="cl-field">
                  <label htmlFor={`${baseId}-from`}>From address or station gate</label>
                  <input
                    ref={fromRef}
                    id={`${baseId}-from`}
                    type="text"
                    value={trip.from}
                    onChange={event => updateTrip({ from: event.target.value })}
                    required
                    maxLength={200}
                  />
                </div>
                <div className="cl-field">
                  <label htmlFor={`${baseId}-to`}>To destination</label>
                  <input
                    id={`${baseId}-to`}
                    type="text"
                    value={trip.to}
                    onChange={event => updateTrip({ to: event.target.value })}
                    required
                    maxLength={200}
                  />
                </div>
              </div>

              <div className="cl-meta-grid">
                <div className="cl-field">
                  <label htmlFor={`${baseId}-date`}>Travel date</label>
                  <input
                    id={`${baseId}-date`}
                    type="date"
                    className="cl-num"
                    value={trip.date}
                    onChange={event => updateTrip({ date: event.target.value })}
                    required
                  />
                </div>

                <div className="cl-field">
                  <label htmlFor={`${baseId}-start`}>Ready from (IST)</label>
                  <input
                    id={`${baseId}-start`}
                    type="time"
                    className="cl-num"
                    value={trip.startTime}
                    onChange={event => updateTrip({ startTime: event.target.value })}
                    required
                  />
                </div>

                <div className="cl-field">
                  <label htmlFor={`${baseId}-timemode`}>Schedule rule</label>
                  <select
                    id={`${baseId}-timemode`}
                    value={trip.timeMode}
                    onChange={event =>
                      updateTrip({ timeMode: event.target.value as TripInput['timeMode'] })
                    }
                  >
                    <option value="depart-by">Depart by deadline</option>
                    <option value="arrive-by">Arrive by deadline</option>
                  </select>
                </div>

                <div className="cl-field">
                  <label htmlFor={`${baseId}-limit`}>Cutoff time (optional)</label>
                  <input
                    id={`${baseId}-limit`}
                    type="time"
                    className="cl-num"
                    value={trip.timeLimit ?? ''}
                    onChange={event =>
                      updateTrip({
                        timeLimit: event.target.value ? event.target.value : null,
                        limitDayOffset: event.target.value ? trip.limitDayOffset ?? 0 : 0,
                      })
                    }
                  />
                </div>

                <div className="cl-field">
                  <label htmlFor={`${baseId}-pax`}>Passengers</label>
                  <input
                    id={`${baseId}-pax`}
                    type="number"
                    className="cl-num"
                    min={1}
                    max={12}
                    value={trip.passengers}
                    onChange={event =>
                      updateTrip({ passengers: Math.max(1, Math.min(12, Number(eValue(event)) || 1)) })
                    }
                    required
                  />
                </div>

                <div className="cl-field">
                  <label htmlFor={`${baseId}-bags`}>Bags / suitcases</label>
                  <input
                    id={`${baseId}-bags`}
                    type="number"
                    className="cl-num"
                    min={0}
                    max={12}
                    value={trip.bags}
                    onChange={event =>
                      updateTrip({ bags: Math.max(0, Math.min(12, Number(eValue(event)) || 0)) })
                    }
                    required
                  />
                </div>

                <div className="cl-field">
                  <label htmlFor={`${baseId}-budget`}>Max budget (₹ total)</label>
                  <input
                    id={`${baseId}-budget`}
                    type="number"
                    className="cl-num"
                    min={0}
                    max={1000000}
                    step="1"
                    placeholder="No limit"
                    value={trip.budget ?? ''}
                    onChange={event =>
                      updateTrip({
                        budget: event.target.value === '' ? null : Math.max(0, Number(event.target.value)),
                      })
                    }
                  />
                </div>

                <div className="cl-field">
                  <label htmlFor={`${baseId}-priority`}>Rank priority</label>
                  <select
                    id={`${baseId}-priority`}
                    value={trip.priority}
                    onChange={event =>
                      updateTrip({ priority: event.target.value as TripInput['priority'] })
                    }
                  >
                    <option value="best">Best fit (balanced)</option>
                    <option value="cheapest">Cheapest total</option>
                    <option value="fastest">Fastest arrival</option>
                  </select>
                </div>
              </div>

              {isIntercity && (
                <div className="cl-intercity-bar">
                  <div className="cl-field" style={{ maxWidth: 260 }}>
                    <label htmlFor={`${baseId}-firstmile`}>First-mile leg (Noida → Station/Airport)</label>
                    <select
                      id={`${baseId}-firstmile`}
                      value={trip.firstMileMode ?? 'cab'}
                      onChange={e => updateTrip({ firstMileMode: e.target.value as FirstMileMode })}
                    >
                      <option value="cab">First-mile cab (up to 4 pax, 3 bags)</option>
                      <option value="auto">First-mile auto (up to 3 pax, 2 bags)</option>
                      <option value="bike">First-mile bike (1 pax, 0 bags)</option>
                    </select>
                  </div>

                  <label className="cl-check-item">
                    <input
                      type="checkbox"
                      checked={trip.lastMileQuote === 'unknown'}
                      onChange={e => updateTrip({ lastMileQuote: e.target.checked ? 'unknown' : 'known' })}
                    />
                    <span>Simulate unpriced Jaipur last-mile meter</span>
                  </label>
                </div>
              )}

              <div className="cl-checks-row">
                <label className="cl-check-item">
                  <input
                    type="checkbox"
                    checked={trip.stepFree}
                    onChange={event => updateTrip({ stepFree: event.target.checked })}
                  />
                  <span>Require verified step-free access</span>
                </label>

                {trip.timeLimit && (
                  <label className="cl-check-item">
                    <input
                      type="checkbox"
                      checked={(trip.limitDayOffset ?? 0) === 1}
                      onChange={event =>
                        updateTrip({ limitDayOffset: event.target.checked ? 1 : 0 })
                      }
                    />
                    <span>Deadline rolls to next day (after midnight)</span>
                  </label>
                )}
              </div>

              {error && (
                <p className="cl-form-error" role="alert">
                  {error}
                </p>
              )}

              <div className="cl-submit-row">
                <span className="cl-sample-note">
                  {isIntercity
                    ? 'Seeded intercity corridor · Compares Rail vs Flight vs Direct NH-48 Cab'
                    : 'Delhi NCR sample · Compare total time across pickup wait and ride'}
                </span>
                <button type="submit" className="cl-submit-btn" disabled={busy}>
                  <span>{busy ? 'Comparing options…' : 'Compare door-to-door options'}</span>
                  <ArrowRight size={17} aria-hidden="true" />
                </button>
              </div>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}

function eValue(e: React.ChangeEvent<HTMLInputElement>): string {
  return e.target.value;
}
