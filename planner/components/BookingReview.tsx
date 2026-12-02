'use client';

import { ArrowUpRight, CheckCircle2, RefreshCw, ShieldAlert, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { StoredBooking, StoredQuote } from '../lib/booking-store';
import { MODE_MEDIA } from '../lib/mode-media';
import {
  buildUberHandoffUrl,
  formatFare,
  formatTime,
  type JourneyOption,
  type TripInput,
} from '../lib/planner';

interface BookingReviewProps {
  option: JourneyOption;
  trip: TripInput;
  onClose: () => void;
}

/**
 * Per-leg pre-booking review modal backed by persistent server quotes,
 * price-delta re-confirmation, idempotency protection against double clicks,
 * and partial-booking recovery when a downstream leg fails.
 */
export default function BookingReview({ option, trip, onClose }: BookingReviewProps) {
  const ref = useRef<HTMLDialogElement | null>(null);
  const [quote, setQuote] = useState<StoredQuote | null>(null);
  const [booking, setBooking] = useState<StoredBooking | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState(() =>
    typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `key_${Date.now()}`
  );
  const [passengerName, setPassengerName] = useState('Aarav Sharma');
  const [contactEmail, setContactEmail] = useState('traveller@example.in');
  const [priceChangedAck, setPriceChangedAck] = useState(true);
  const [busy, setBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function initQuote() {
      setBusy(true);
      setStatusMessage(null);
      try {
        const res = await fetch('/api/bookings/quote', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ trip, mode: option.mode }),
        });
        const data = await res.json();
        if (!cancelled && res.ok && data.quote) {
          setQuote(data.quote as StoredQuote);
        }
      } catch {
        // Offline / preview safe fallback: keep local option display
      } finally {
        if (!cancelled) setBusy(false);
      }
    }
    void initQuote();
    return () => {
      cancelled = true;
    };
  }, [option.mode, trip]);

  async function handleRefreshQuote() {
    setBusy(true);
    setStatusMessage(null);
    try {
      const res = await fetch('/api/bookings/quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          trip,
          mode: option.mode,
          previousQuoteId: quote?.quoteId,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.quote) {
        setStatusMessage(data.error ?? 'Could not refresh quote.');
        return;
      }
      const nextQuote = data.quote as StoredQuote;
      setQuote(nextQuote);
      if (nextQuote.priceChanged) {
        setPriceChangedAck(false);
        setStatusMessage(
          `Fare changed to ${nextQuote.priceSummary}. Review and tick confirmation below before booking.`
        );
      } else {
        setPriceChangedAck(true);
        setStatusMessage(`Quote refreshed at ${formatTime(nextQuote.createdAt)} IST.`);
      }
    } catch {
      setStatusMessage('Could not reach server to refresh quote.');
    } finally {
      setBusy(false);
    }
  }

  async function handleConfirmBooking() {
    if (!quote || busy || (quote.priceChanged && !priceChangedAck)) return;
    setBusy(true);
    setStatusMessage(null);
    try {
      const res = await fetch('/api/bookings/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          quoteId: quote.quoteId,
          idempotencyKey,
          confirmedTotalMinor: quote.totalMinor,
          passengerName,
          contactEmail,
        }),
      });
      const data = await res.json();
      if (!res.ok && res.status !== 207) {
        if (data.code === 'QUOTE_EXPIRED') {
          setStatusMessage('Quote expired. Click Refresh quote for current pricing.');
        } else if (data.code === 'PRICE_CHANGED' && data.quote) {
          setQuote(data.quote as StoredQuote);
          setPriceChangedAck(false);
          setStatusMessage('Fare changed during checkout. Confirm the updated total below.');
        } else {
          setStatusMessage(data.error ?? 'Could not complete sandbox booking.');
        }
        return;
      }
      if (data.booking) {
        setBooking(data.booking as StoredBooking);
        setStatusMessage(
          data.deduplicated
            ? 'Duplicate request prevented via idempotency key — showing stored booking.'
            : data.booking.status === 'partial'
            ? 'Partial confirmation: leg reference preserved, remaining leg needs recovery.'
            : 'Sandbox / test-mode booking recorded cleanly.'
        );
      }
    } catch {
      setStatusMessage('Network interruption while confirming. Use Check booking status before retrying.');
    } finally {
      setBusy(false);
    }
  }

  function startNewDraft() {
    setBooking(null);
    setIdempotencyKey(
      typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `key_${Date.now()}`
    );
  }

  const uberUrl = buildUberHandoffUrl(trip.from, trip.to);
  const env = quote?.environment ?? option.leg.environment;
  const hasSandboxLeg = option.legs.some(leg => leg.bookingCapability === 'sandbox');
  const envLabel =
    env === 'sandbox'
      ? 'SANDBOX TEST MODE — NO REAL CHARGE'
      : 'SAMPLE ESTIMATE — REAL TRANSACTIONS DISABLED';

  return (
    <dialog
      ref={ref}
      className="desk-dialog cl-review-dialog"
      aria-labelledby="cl-review-heading"
      onCancel={event => {
        event.preventDefault();
        onClose();
      }}
      onClick={event => {
        if (event.target === ref.current) onClose();
      }}
    >
      <div className="dialog-title">
        <span className="dialog-kind">{envLabel}</span>
        <button type="button" className="icon-action" onClick={onClose} aria-label="Close booking review">
          <X size={18} />
        </button>
      </div>

      <div className="cl-detail-title-group" style={{ marginBottom: 12 }}>
        <img
          className="cl-option-vehicle-img"
          src={MODE_MEDIA[option.mode].src}
          alt={MODE_MEDIA[option.mode].alt}
          width={56}
          height={42}
          style={{ width: 56, height: 42 }}
        />
        <h2 id="cl-review-heading" style={{ margin: 0 }}>Review {option.label}</h2>
      </div>

      <div className="cl-review-env-banner" role="note">
        <ShieldAlert size={16} aria-hidden="true" />
        <span>
          Real payments and live ticketing are disabled by default.
          {hasSandboxLeg ? ' Eligible flight legs run in Duffel/sandbox test mode.' : ' Local rides use sample fares.'}
        </span>
      </div>

      <dl className="cl-review-grid">
        <div>
          <dt>Travellers &amp; date</dt>
          <dd className="cl-num">
            {trip.passengers} traveller{trip.passengers > 1 ? 's' : ''} · {trip.date}
          </dd>
        </div>
        <div>
          <dt>Total known fare</dt>
          <dd className="cl-num cl-review-total">{quote?.priceSummary ?? option.priceSummary}</dd>
        </div>
        <div>
          <dt>Itinerary</dt>
          <dd>{trip.from} → {trip.to}</dd>
        </div>
        <div>
          <dt>Quote window</dt>
          <dd className="cl-num">
            {quote ? `Valid until ${formatTime(quote.expiresAt)} IST` : 'Estimate loaded'}
          </dd>
        </div>
      </dl>

      {/* Per-leg breakdown */}
      <div className="cl-review-legs">
        {option.legs.map((leg, index) => (
          <div key={`${leg.mode}-${index}`} className="cl-review-leg-row">
            <div>
              <strong>
                Leg {index + 1}: {leg.provider} ({leg.mode})
              </strong>
              <span>
                {leg.origin} → {leg.destination} · {formatTime(leg.departure)}–{formatTime(leg.arrival)} IST
              </span>
            </div>
            <span className="cl-num cl-leg-fare">
              {leg.amountMinor === null
                ? 'Unpriced'
                : formatFare((leg.amountMinor + leg.mandatoryFeesMinor) / 100)}
            </span>
          </div>
        ))}
      </div>

      {quote?.priceChanged && (
        <div className="cl-review-delta" role="alert">
          <strong>Fare changed during quote refresh ({quote.priceSummary}).</strong>
          <label className="cl-review-ack">
            <input
              type="checkbox"
              checked={priceChangedAck}
              onChange={event => setPriceChangedAck(event.target.checked)}
            />
            <span>I accept the updated quote total before confirming.</span>
          </label>
        </div>
      )}

      {!booking ? (
        <div className="cl-review-form">
          <div className="cl-review-inputs">
            <label>
              <span>Lead passenger name</span>
              <input
                type="text"
                value={passengerName}
                onChange={e => setPassengerName(e.target.value)}
                minLength={2}
                maxLength={100}
              />
            </label>
            <label>
              <span>Receipt email (test record only)</span>
              <input
                type="email"
                value={contactEmail}
                onChange={e => setContactEmail(e.target.value)}
                maxLength={120}
              />
            </label>
          </div>
          <p className="cl-review-terms">
            <strong>Idempotency key:</strong> <code className="cl-num">{idempotencyKey.slice(0, 18)}…</code> · Only
            minimal traveller contact fields are stored locally.
          </p>
        </div>
      ) : (
        <div className="cl-booking-receipt" role="status">
          <div className="cl-receipt-head">
            <CheckCircle2 size={18} aria-hidden="true" />
            <strong>
              {booking.status === 'partial'
                ? `Partial booking saved (${booking.bookingId})`
                : `Test booking confirmed (${booking.bookingId})`}
            </strong>
          </div>
          <ul className="cl-receipt-legs">
            {booking.legs.map(leg => (
              <li key={leg.legIndex}>
                <span>
                  Leg {leg.legIndex + 1} ({leg.mode}):{' '}
                  {leg.status === 'confirmed'
                    ? `Confirmed ref ${leg.confirmationRef}`
                    : `Needs recovery (${leg.errorMessage})`}
                </span>
                {leg.recoveryAction && (
                  <a href={leg.recoveryAction.handoffUrl} target="_blank" rel="noopener noreferrer">
                    {leg.recoveryAction.label}
                  </a>
                )}
              </li>
            ))}
          </ul>
          <button type="button" className="cl-secondary-btn" onClick={startNewDraft} style={{ marginTop: 8 }}>
            Start another review
          </button>
        </div>
      )}

      {statusMessage && <p className="cl-review-status" role="status">{statusMessage}</p>}

      <div className="cl-review-actions">
        <button
          type="button"
          className="cl-review-refresh"
          onClick={() => void handleRefreshQuote()}
          disabled={busy}
        >
          <RefreshCw size={15} aria-hidden="true" />
          <span>Refresh quote</span>
        </button>

        {!booking && quote && (
          <button
            type="button"
            className="cl-primary-btn"
            disabled={busy || !priceChangedAck || !passengerName.trim() || !contactEmail.trim()}
            onClick={() => void handleConfirmBooking()}
          >
            {busy ? 'Confirming…' : hasSandboxLeg ? 'Confirm sandbox test booking' : 'Record demo confirmation'}
          </button>
        )}

        <a className="cl-review-handoff" href={uberUrl} target="_blank" rel="noopener noreferrer">
          Check fare in Uber
          <ArrowUpRight size={15} aria-hidden="true" />
        </a>
      </div>

      <p className="cl-review-disclaimer">
        Uber fares stay outside Clarion rankings; opening Uber leaves this site and is never a confirmed booking.
      </p>
    </dialog>
  );
}
