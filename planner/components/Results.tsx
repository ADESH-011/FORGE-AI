'use client';

import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Info,
  Luggage,
  MessageCircle,
  SlidersHorizontal,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { MODE_MEDIA } from '../lib/mode-media';
import {
  buildUberHandoffUrl,
  formatFare,
  formatTime,
  jaipurSampleTrip,
  type FirstMileMode,
  type JourneyOption,
  type JourneyResult,
  type Mode,
  type TripInput,
} from '../lib/planner';
import BookingReview from './BookingReview';
import './results.css';

interface ResultsProps {
  original: JourneyResult;
  current: JourneyResult;
  busy: boolean;
  error: string | null;
  onEdit: () => void;
  onGuide: () => void;
  onSample: () => void;
  onChange: (trip: TripInput) => void;
}

function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

function Timeline({ option, scale }: { option: JourneyOption; scale: number }) {
  const safeScale = Math.max(1, scale, option.totalMinutes);
  return (
    <div className="cl-timeline-wrap">
      <div
        className="cl-timeline-bar"
        role="img"
        aria-label={`Proportional timeline totaling ${option.totalMinutes} minutes: ${option.segments
          .map(seg => `${seg.label} ${seg.minutes} minutes`)
          .join(', ')}`}
      >
        {option.segments.map((seg, idx) => {
          const pct = Math.max(6, Number(((seg.minutes / safeScale) * 100).toFixed(1)));
          return (
            <div
              key={`${seg.kind}-${idx}`}
              className={`cl-seg cl-seg-${seg.kind}`}
              style={{ width: `${pct}%`, animationDelay: `${idx * 70}ms` }}
              title={`${seg.label}: ${seg.minutes} min`}
            >
              <span className="cl-seg-tag cl-num">{seg.minutes}m</span>
            </div>
          );
        })}
      </div>

      <ol className="cl-timeline-text">
        {option.segments.map((seg, idx) => (
          <li key={`${seg.kind}-txt-${idx}`}>
            <span className={`cl-seg-dot cl-seg-${seg.kind}`} aria-hidden="true" />
            <strong>{seg.label}</strong>
            <span className="cl-num">{seg.minutes} min</span>
            {seg.detail && <span className="cl-seg-detail">{seg.detail}</span>}
          </li>
        ))}
      </ol>
    </div>
  );
}

function ScenarioDifference({
  original,
  current,
}: {
  original: JourneyResult;
  current: JourneyResult;
}) {
  if (JSON.stringify(original.trip) === JSON.stringify(current.trip)) return null;

  const origOpt =
    original.options.find(o => o.mode === original.recommended) ?? original.options.find(o => o.eligible) ?? null;
  const currOpt =
    current.options.find(o => o.mode === current.recommended) ?? current.options.find(o => o.eligible) ?? null;

  if (!origOpt || !currOpt) {
    return (
      <section className="cl-whatif-diff" aria-label="Before and after comparison">
        <h3>Before vs after comparison</h3>
        <p>
          {!currOpt
            ? 'Your adjusted constraints filtered out all seeded options.'
            : `Original search had no match; adjusting settings unlocked ${currOpt.label} at ${currOpt.priceSummary}.`}
        </p>
      </section>
    );
  }

  const priceDeltaMinor = currOpt.knownFareMinor - origOpt.knownFareMinor;
  const arrDelta = Math.round((Date.parse(currOpt.arrival) - Date.parse(origOpt.arrival)) / 60_000);
  const transferDelta = currOpt.transfers - origOpt.transfers;

  const priceText =
    origOpt.unpricedLegCount > 0 || currOpt.unpricedLegCount > 0
      ? `${origOpt.priceSummary} → ${currOpt.priceSummary}`
      : priceDeltaMinor === 0
      ? `Same (${currOpt.priceSummary})`
      : `${priceDeltaMinor > 0 ? '+' : '−'}${formatFare(Math.abs(priceDeltaMinor) / 100)} (${origOpt.priceSummary} → ${currOpt.priceSummary})`;

  const arrText =
    arrDelta === 0
      ? `Same arrival (${formatTime(currOpt.arrival)} IST)`
      : `${Math.abs(arrDelta)} min ${arrDelta < 0 ? 'earlier' : 'later'} (${formatTime(currOpt.arrival)} IST)`;

  return (
    <section className="cl-whatif-diff" aria-label="Before and after comparison">
      <h3>Before vs after comparison</h3>
      <p className="cl-diff-sub">
        Comparing original <strong>{origOpt.label}</strong> against updated <strong>{currOpt.label}</strong>:
      </p>
      <dl className="cl-diff-grid">
        <div>
          <dt>Fare difference</dt>
          <dd className="cl-num">{priceText}</dd>
        </div>
        <div>
          <dt>Arrival impact</dt>
          <dd className="cl-num">{arrText}</dd>
        </div>
        <div>
          <dt>Transfers</dt>
          <dd className="cl-num">
            {transferDelta === 0 ? `${currOpt.transfers}` : `${origOpt.transfers} → ${currOpt.transfers}`}
          </dd>
        </div>
      </dl>
    </section>
  );
}

function WhatIfFields({
  trip,
  corridor,
  busy,
  onChange,
}: {
  trip: TripInput;
  corridor?: JourneyResult['corridor'];
  busy: boolean;
  onChange: (next: TripInput) => void;
}) {
  const firstMile: FirstMileMode = trip.firstMileMode ?? (corridor === 'noida-jaipur' ? 'cab' : 'auto');
  return (
    <section className="cl-whatif-panel" aria-labelledby="cl-whatif-title">
      <div className="cl-whatif-head">
        <SlidersHorizontal size={16} aria-hidden="true" />
        <h3 id="cl-whatif-title">What changes if…?</h3>
      </div>

      <div className="cl-whatif-grid">
        <label className="cl-mini-field">
          <span>Passengers</span>
          <input
            type="number"
            className="cl-num"
            min={1}
            max={12}
            disabled={busy}
            value={trip.passengers}
            onChange={e =>
              onChange({ ...trip, passengers: Math.max(1, Math.min(12, Number(e.target.value) || 1)) })
            }
          />
        </label>

        <label className="cl-mini-field">
          <span>Depart ready time</span>
          <input
            type="time"
            className="cl-num"
            disabled={busy}
            value={trip.startTime}
            onChange={e => onChange({ ...trip, startTime: e.target.value })}
          />
        </label>

        <label className="cl-mini-field">
          <span>Cutoff rule</span>
          <select
            disabled={busy}
            value={trip.timeMode}
            onChange={e => onChange({ ...trip, timeMode: e.target.value as TripInput['timeMode'] })}
          >
            <option value="depart-by">Depart by</option>
            <option value="arrive-by">Arrive by</option>
          </select>
        </label>

        <label className="cl-mini-field">
          <span>Cutoff (optional)</span>
          <input
            type="time"
            className="cl-num"
            disabled={busy}
            value={trip.timeLimit ?? ''}
            onChange={e =>
              onChange({
                ...trip,
                timeLimit: e.target.value ? e.target.value : null,
                limitDayOffset: e.target.value ? trip.limitDayOffset ?? 0 : 0,
              })
            }
          />
        </label>
      </div>

      <div className="cl-firstmile-row">
        <span className="cl-firstmile-label">Preferred first-mile mode:</span>
        <div className="cl-firstmile-pills" role="group" aria-label="First-mile mode preference">
          {(['auto', 'cab', 'bike'] as const).map(mode => (
            <button
              key={mode}
              type="button"
              disabled={busy}
              aria-pressed={firstMile === mode}
              className={firstMile === mode ? 'is-active' : ''}
              onClick={() => onChange({ ...trip, firstMileMode: mode })}
            >
              {mode === 'auto' ? 'Auto' : mode === 'cab' ? 'Cab' : 'Bike'}
            </button>
          ))}
        </div>
      </div>

      {corridor === 'noida-jaipur' && (
        <label className="cl-check-item" style={{ marginTop: 10 }}>
          <input
            type="checkbox"
            disabled={busy}
            checked={trip.lastMileQuote === 'unknown'}
            onChange={e => onChange({ ...trip, lastMileQuote: e.target.checked ? 'unknown' : 'known' })}
          />
          <span>Leave Jaipur last-mile unpriced (unknown meter)</span>
        </label>
      )}
    </section>
  );
}

export default function Results({
  original,
  current,
  busy,
  error,
  onEdit,
  onGuide,
  onSample,
  onChange,
}: ResultsProps) {
  const defaultSelected: Mode | null =
    current.recommended ?? current.options.find(o => o.eligible)?.mode ?? current.options[0]?.mode ?? null;

  const [selectedMode, setSelectedMode] = useState<Mode | null>(defaultSelected);
  const [reviewOpen, setReviewOpen] = useState(false);

  useEffect(() => {
    setSelectedMode(
      current.recommended ?? current.options.find(o => o.eligible)?.mode ?? current.options[0]?.mode ?? null
    );
  }, [current]);

  const selected = current.options.find(o => o.mode === selectedMode) ?? current.options[0] ?? null;
  const maxDuration = Math.max(1, ...current.options.map(o => o.totalMinutes));
  const uberUrl = buildUberHandoffUrl(current.trip.from, current.trip.to);

  return (
    <div className="cl-results-page">
      <div className="cl-results-ribbon">
        <div className="cl-results-ribbon-inner">
          <div className="cl-ribbon-left">
            <button type="button" className="cl-back-btn" onClick={onEdit}>
              <ArrowLeft size={16} aria-hidden="true" />
              <span>Edit search</span>
            </button>
            <div className="cl-route-summary">
              <span className="cl-demo-pill">
                {current.dataNotice ? current.dataNotice.toUpperCase() : 'DEMO MODE · NO REAL BOOKINGS'}
              </span>
              <h1 id="results-heading" tabIndex={-1}>
                {current.trip.from} <span aria-hidden="true">→</span> {current.trip.to}
              </h1>
              <p className="cl-num">
                {current.trip.date} · From {current.trip.startTime} IST · {current.trip.passengers} traveller
                {current.trip.passengers > 1 ? 's' : ''} · {current.trip.bags} bag
                {current.trip.bags === 1 ? '' : 's'}
                {current.trip.budget !== null ? ` · Budget ≤ ${formatFare(current.trip.budget)}` : ''}
              </p>
            </div>
          </div>

          <button type="button" className="cl-guide-trigger" onClick={onGuide}>
            <MessageCircle size={16} aria-hidden="true" />
            <span>Ask Clarion about this trip</span>
          </button>
        </div>
      </div>

      <div className="cl-results-shell">
        {error && (
          <div className="cl-status-banner cl-banner-error" role="alert">
            <AlertTriangle size={18} aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {current.coverage !== 'supported' ? (
          <section className="cl-coverage-card" aria-live="polite">
            <Info size={20} aria-hidden="true" />
            <div>
              <h2>{current.coverage === 'clarify' ? 'Exact pickup or area needed' : 'Outside seeded corridors'}</h2>
              <p>{current.explanation}</p>
              <div className="cl-coverage-actions">
                <button type="button" className="cl-primary-btn" onClick={onSample} disabled={busy}>
                  Load seeded Delhi sample
                </button>
                <button
                  type="button"
                  className="cl-secondary-btn"
                  onClick={() => onChange(jaipurSampleTrip(current.trip.date))}
                  disabled={busy}
                >
                  Load Noida → Jaipur (2 pax)
                </button>
                <button type="button" className="cl-secondary-btn" onClick={onEdit}>
                  Edit addresses
                </button>
              </div>
            </div>
          </section>
        ) : (
          <div className="cl-results-grid">
            <section className="cl-detail-column" aria-label="Recommended journey detail">
              {selected ? (
                <article className={`cl-detail-card ${selected.eligible ? '' : 'is-ineligible'}`}>
                  <div className="cl-detail-badges">
                    {selected.mode === current.recommended && (
                      <span className="cl-badge-saffron">Best fit recommendation</span>
                    )}
                    {selected.mode === current.cheapest && <span className="cl-badge-ink">Cheapest</span>}
                    {selected.mode === current.fastest && <span className="cl-badge-indigo">Fastest</span>}
                    {selected.unpricedLegCount > 0 && (
                      <span className="cl-badge-warn">Contains unpriced leg (excluded from cheapest)</span>
                    )}
                    {!selected.eligible && (
                      <span className="cl-badge-warn">Ineligible for current filters</span>
                    )}
                  </div>

                  <div className="cl-detail-header">
                    <div className="cl-detail-title-group">
                      <img
                        className="cl-detail-vehicle-img"
                        src={MODE_MEDIA[selected.mode].src}
                        alt={MODE_MEDIA[selected.mode].alt}
                        width={84}
                        height={62}
                      />
                      <div>
                        <h2>{selected.label}</h2>
                        <p className="cl-detail-sub">
                          {selected.leg.provider} · {selected.leg.environment.toUpperCase()} {selected.leg.priceType}
                        </p>
                      </div>
                    </div>
                    <div className="cl-detail-price cl-num">
                      <strong>{selected.priceSummary}</strong>
                      <span>
                        {selected.unpricedLegCount > 0
                          ? 'partial quote'
                          : selected.legs.length > 1
                          ? `${selected.legs.length}-leg combined total`
                          : selected.leg.basis === 'vehicle'
                          ? 'per vehicle'
                          : 'per passenger'}
                      </span>
                    </div>
                  </div>

                  <div className="cl-timing-strip cl-num">
                    <div>
                      <span>Pickup</span>
                      <strong>{formatTime(selected.pickup)} IST</strong>
                    </div>
                    <div>
                      <span>Arrive</span>
                      <strong>{formatTime(selected.arrival)} IST</strong>
                    </div>
                    <div>
                      <span>Total duration</span>
                      <strong>{formatDuration(selected.totalMinutes)}</strong>
                    </div>
                    <div>
                      <span>Transfers</span>
                      <strong>{selected.transfers}</strong>
                    </div>
                  </div>

                  <div className="cl-section-label">Proportional door-to-door timeline</div>
                  <Timeline option={selected} scale={maxDuration} />

                  <div className="cl-tradeoff-box">
                    {selected.eligible ? (
                      <>
                        <CheckCircle2 size={17} aria-hidden="true" />
                        <p>{current.explanation}</p>
                      </>
                    ) : (
                      <>
                        <AlertTriangle size={17} aria-hidden="true" />
                        <div>
                          <strong>Excluded because:</strong>
                          <ul>
                            {selected.reasons.map(reason => (
                              <li key={reason}>{reason}</li>
                            ))}
                          </ul>
                        </div>
                      </>
                    )}
                  </div>

                  {selected.legs.length > 1 && (
                    <div className="cl-legs-breakdown">
                      <div className="cl-section-label">Individual leg breakdown</div>
                      <ul>
                        {selected.legs.map((leg, i) => (
                          <li key={`${leg.mode}-${i}`}>
                            <span>
                              <strong>{leg.origin} → {leg.destination}</strong> ({leg.provider} · {leg.environment})
                            </span>
                            <span className="cl-num">
                              {leg.amountMinor === null
                                ? 'Unknown fare'
                                : formatFare((leg.amountMinor + leg.mandatoryFeesMinor) / 100)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="cl-capacity-row">
                    <span>
                      <Users size={15} aria-hidden="true" />
                      Seats up to {selected.capacity}
                    </span>
                    <span>
                      <Luggage size={15} aria-hidden="true" />
                      Fits {selected.bagCapacity} bag{selected.bagCapacity === 1 ? '' : 's'}
                    </span>
                    <span>
                      <Clock size={15} aria-hidden="true" />
                      {selected.waitMinutes}m wait/buffers + {selected.rideMinutes}m travel
                    </span>
                  </div>

                  <div className="cl-detail-actions">
                    <button
                      type="button"
                      className="cl-primary-btn"
                      onClick={() => setReviewOpen(true)}
                      disabled={busy}
                    >
                      Review &amp; confirm booking
                    </button>

                    <a
                      className="cl-uber-link"
                      href={uberUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Check fare in Uber
                      <ArrowUpRight size={15} aria-hidden="true" />
                    </a>
                  </div>

                  <p className="cl-provenance">
                    Source: {selected.leg.source} · Retrieved {formatTime(selected.leg.retrievedAt)} IST · Uber is
                    shown outside rankings; opening Uber does not confirm a booking.
                  </p>
                </article>
              ) : null}

              <ScenarioDifference original={original} current={current} />
            </section>

            <aside className="cl-list-column" aria-label="All journey options and what-if controls">
              <div className="cl-priority-bar" role="group" aria-label="Rank priority">
                {(['best', 'cheapest', 'fastest'] as const).map(priority => (
                  <button
                    key={priority}
                    type="button"
                    disabled={busy}
                    aria-pressed={current.trip.priority === priority}
                    className={current.trip.priority === priority ? 'is-active' : ''}
                    onClick={() => onChange({ ...current.trip, priority })}
                  >
                    {priority === 'best' ? 'Best fit' : priority === 'cheapest' ? 'Cheapest' : 'Fastest'}
                  </button>
                ))}
              </div>

              {current.suggestion && (
                <div className="cl-suggestion-box" role="status">
                  <AlertTriangle size={17} aria-hidden="true" />
                  <div>
                    <strong>Smallest useful change:</strong>
                    <p>{current.suggestion}</p>
                  </div>
                </div>
              )}

              <div className="cl-options-list">
                {current.options.map(option => {
                  const isSelected = selected?.mode === option.mode;
                  const isRec = current.recommended === option.mode;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setSelectedMode(option.mode)}
                      className={`cl-option-card ${isSelected ? 'is-selected' : ''} ${
                        !option.eligible ? 'is-disabled-card' : ''
                      }`}
                    >
                      <div className="cl-option-top">
                        <div className="cl-option-ident">
                          <img
                            className="cl-option-vehicle-img"
                            src={MODE_MEDIA[option.mode].src}
                            alt=""
                            width={46}
                            height={34}
                          />
                          <div>
                            <strong>{option.label}</strong>
                            <span className="cl-option-times cl-num">
                              {formatTime(option.pickup)} → {formatTime(option.arrival)} IST
                            </span>
                          </div>
                        </div>
                        <div className="cl-option-metrics cl-num">
                          <span className="cl-option-fare">{option.priceSummary}</span>
                          <span className="cl-option-dur">{formatDuration(option.totalMinutes)}</span>
                        </div>
                      </div>

                      <div className="cl-mini-bar" aria-hidden="true">
                        {option.segments.map((seg, i) => (
                          <span
                            key={`${option.id}-mini-${i}`}
                            className={`cl-seg-${seg.kind}`}
                            style={{ width: `${Math.max(8, (seg.minutes / maxDuration) * 100)}%` }}
                          />
                        ))}
                      </div>

                      <div className="cl-option-foot">
                        {option.eligible ? (
                          <span className={isRec ? 'cl-tag-saffron' : 'cl-tag-neutral'}>
                            {isRec ? 'Recommended' : option.unpricedLegCount > 0 ? 'Unpriced leg' : 'Eligible'}
                          </span>
                        ) : (
                          <span className="cl-tag-warn">{option.reasons[0]}</span>
                        )}
                        <span className="cl-option-cap cl-num">
                          {option.capacity} pax · {option.bagCapacity} bags
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              <WhatIfFields trip={current.trip} corridor={current.corridor} busy={busy} onChange={onChange} />
            </aside>
          </div>
        )}
      </div>

      {reviewOpen && selected && (
        <BookingReview
          option={selected}
          trip={current.trip}
          onClose={() => setReviewOpen(false)}
        />
      )}
    </div>
  );
}
