import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { buildUberHandoffUrl, formatFare, searchJourneys, type JourneyLeg, type Mode, type TripInput } from "./planner";
import { lookupDuffelSandboxOrder } from "./providers/duffel-sandbox";
import { localDemoProvider } from "./providers/local-demo";

export interface StoredQuote {
  quoteId: string;
  trip: TripInput;
  mode: Mode;
  label: string;
  environment: "demo" | "sandbox" | "estimated" | "live";
  totalMinor: number;
  unpricedLegCount: number;
  priceSummary: string;
  legs: JourneyLeg[];
  createdAt: string;
  expiresAt: string;
  previousTotalMinor?: number;
  priceChanged?: boolean;
  priceDeltaMinor?: number;
}

export interface BookedLegRecord {
  legIndex: number;
  mode: string;
  provider: string;
  origin: string;
  destination: string;
  amountMinor: number | null;
  status: "confirmed" | "failed" | "unconfirmed" | "handoff_required";
  confirmationRef?: string;
  providerOrderId?: string;
  recoveryAction?: {
    label: string;
    handoffUrl: string;
    canRetry: boolean;
  };
  errorMessage?: string;
}

export interface StoredBooking {
  bookingId: string;
  quoteId: string;
  idempotencyKey: string;
  status: "confirmed" | "partial" | "timed_out" | "failed";
  environment: "demo" | "sandbox" | "estimated" | "live";
  mode: Mode;
  label: string;
  passengerName: string;
  contactEmailMasked: string;
  totalMinor: number;
  priceSummary: string;
  legs: BookedLegRecord[];
  createdAt: string;
  updatedAt: string;
}

interface BookingDatabase {
  quotes: Record<string, StoredQuote>;
  bookings: Record<string, StoredBooking>;
  idempotencyIndex: Record<string, string>;
}

const emptyDb = (): BookingDatabase => ({ quotes: {}, bookings: {}, idempotencyIndex: {} });

let writeQueue = Promise.resolve();

function resolveDbPath(): string {
  const custom = process.env.CLARION_DB_PATH?.trim();
  if (custom) return path.resolve(custom);
  return path.join(process.cwd(), ".clarion-data", "bookings.json");
}

function maskEmail(email: string): string {
  const [user, domain] = email.split("@");
  if (!domain) return "***";
  const prefix = user.slice(0, 2);
  return `${prefix}***@${domain}`;
}

async function readDb(): Promise<BookingDatabase> {
  const dbPath = resolveDbPath();
  try {
    const raw = await readFile(dbPath, "utf8");
    const parsed = JSON.parse(raw) as Partial<BookingDatabase>;
    return {
      quotes: parsed.quotes ?? {},
      bookings: parsed.bookings ?? {},
      idempotencyIndex: parsed.idempotencyIndex ?? {},
    };
  } catch {
    return emptyDb();
  }
}

async function writeDb(db: BookingDatabase): Promise<void> {
  const dbPath = resolveDbPath();
  const dir = path.dirname(dbPath);
  await mkdir(dir, { recursive: true });
  const tempPath = `${dbPath}.${randomUUID()}.tmp`;
  await writeFile(tempPath, JSON.stringify(db, null, 2), "utf8");
  await rename(tempPath, dbPath);
}

function withStoreLock<T>(task: (db: BookingDatabase) => Promise<{ db?: BookingDatabase; result: T }>): Promise<T> {
  const next = writeQueue.then(async () => {
    const db = await readDb();
    const out = await task(db);
    if (out.db) {
      await writeDb(out.db);
    }
    return out.result;
  });
  writeQueue = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

export async function createOrRefreshQuote(params: {
  trip: TripInput;
  mode: Mode;
  previousQuoteId?: string;
  simulatePriceChangeMinor?: number;
  simulateExpired?: boolean;
}): Promise<{ ok: true; quote: StoredQuote } | { ok: false; status: number; code: string; message: string }> {
  const result = searchJourneys(params.trip, new Date(), localDemoProvider.search());
  const option = result.options.find(item => item.mode === params.mode);
  if (!option) {
    return {
      ok: false,
      status: 404,
      code: "OPTION_NOT_FOUND",
      message: result.explanation || "No matching journey option exists for this route.",
    };
  }

  return withStoreLock<{ ok: true; quote: StoredQuote }>(async db => {
    const delta = params.simulatePriceChangeMinor ?? 0;
    const adjustedMinor = Math.max(0, option.knownFareMinor + delta);
    const priceSummary =
      option.unpricedLegCount === 0
        ? formatFare(adjustedMinor / 100)
        : `${formatFare(adjustedMinor / 100)} known + ${option.unpricedLegCount} unpriced leg`;

    const nowMs = Date.now();
    const expiresAt = params.simulateExpired
      ? new Date(nowMs - 60_000).toISOString()
      : new Date(nowMs + 10 * 60_000).toISOString();

    const prevQuote = params.previousQuoteId ? db.quotes[params.previousQuoteId] : undefined;
    const previousTotalMinor = prevQuote?.totalMinor;
    const priceChanged = previousTotalMinor !== undefined && previousTotalMinor !== adjustedMinor;

    const hasSandboxLeg = option.legs.some(leg => leg.environment === "sandbox");
    const quote: StoredQuote = {
      quoteId: `qt_${randomUUID().replace(/-/g, "").slice(0, 12)}`,
      trip: params.trip,
      mode: option.mode,
      label: option.label,
      environment: hasSandboxLeg ? "sandbox" : option.leg.environment,
      totalMinor: adjustedMinor,
      unpricedLegCount: option.unpricedLegCount,
      priceSummary,
      legs: option.legs,
      createdAt: new Date(nowMs).toISOString(),
      expiresAt,
      ...(previousTotalMinor !== undefined ? { previousTotalMinor } : {}),
      ...(priceChanged ? { priceChanged: true, priceDeltaMinor: adjustedMinor - previousTotalMinor } : {}),
    };

    db.quotes[quote.quoteId] = quote;
    return { db, result: { ok: true as const, quote } };
  });
}

export type ConfirmBookingOutcome =
  | { ok: true; status: 200 | 207; deduplicated: boolean; booking: StoredBooking }
  | {
      ok: false;
      status: number;
      code: string;
      message: string;
      quote?: StoredQuote;
      booking?: StoredBooking;
    };

export async function confirmQuoteBooking(params: {
  quoteId: string;
  idempotencyKey: string;
  confirmedTotalMinor: number;
  passengerName: string;
  contactEmail: string;
  simulateFailureMode?: "none" | "second_leg_fail" | "timeout" | "provider_down";
}): Promise<ConfirmBookingOutcome> {
  return withStoreLock<ConfirmBookingOutcome>(async db => {
    // 1. Idempotency check & timeout status verification BEFORE creating duplicate orders
    const existingId = db.idempotencyIndex[params.idempotencyKey];
    if (existingId && db.bookings[existingId]) {
      const existing = db.bookings[existingId];
      if (existing.status === "timed_out") {
        // Check remote/authoritative leg status before retrying
        for (const leg of existing.legs) {
          if (leg.providerOrderId) {
            const lookup = await lookupDuffelSandboxOrder(leg.providerOrderId);
            if (lookup.ok && lookup.bookingReference) {
              leg.status = "confirmed";
              leg.confirmationRef = lookup.bookingReference;
            }
          }
        }
        const stillUnconfirmed = existing.legs.some(leg => leg.status === "unconfirmed");
        if (!stillUnconfirmed) {
          existing.status = existing.legs.some(l => l.status === "failed") ? "partial" : "confirmed";
          existing.updatedAt = new Date().toISOString();
          db.bookings[existingId] = existing;
        }
        return {
          db,
          result: {
            ok: true as const,
            status: existing.status === "partial" ? (207 as const) : (200 as const),
            deduplicated: true,
            booking: existing,
          },
        };
      }

      return {
        result: {
          ok: true as const,
          status: existing.status === "partial" ? (207 as const) : (200 as const),
          deduplicated: true,
          booking: existing,
        },
      };
    }

    const quote = db.quotes[params.quoteId];
    if (!quote) {
      return {
        result: {
          ok: false as const,
          status: 404,
          code: "QUOTE_NOT_FOUND",
          message: "Quote was not found. Refresh the itinerary and request a new quote.",
        },
      };
    }

    // 2. Enforce real-transaction lock by default
    if (quote.environment === "live" && process.env.CLARION_ENABLE_LIVE_BOOKINGS !== "true") {
      return {
        result: {
          ok: false as const,
          status: 403,
          code: "LIVE_BOOKING_DISABLED",
          message: "Live transactions are disabled by default. Use demo or sandbox test mode.",
        },
      };
    }

    // 3. Enforce quote expiry
    if (Date.parse(quote.expiresAt) <= Date.now()) {
      return {
        result: {
          ok: false as const,
          status: 409,
          code: "QUOTE_EXPIRED",
          message: "This quote has expired. Refresh the quote before confirming.",
          quote,
        },
      };
    }

    // 4. Enforce price-change confirmation
    if (params.confirmedTotalMinor !== quote.totalMinor) {
      return {
        result: {
          ok: false as const,
          status: 409,
          code: "PRICE_CHANGED",
          message: `The quote total (${quote.priceSummary}) changed since you opened review. Re-confirm the updated total.`,
          quote,
        },
      };
    }

    if (params.simulateFailureMode === "provider_down") {
      return {
        result: {
          ok: false as const,
          status: 503,
          code: "PROVIDER_UNAVAILABLE",
          message: "The transport provider could not be reached. No legs were charged or booked.",
        },
      };
    }

    const nowIso = new Date().toISOString();
    const bookingId = `bk_${randomUUID().replace(/-/g, "").slice(0, 12)}`;

    if (params.simulateFailureMode === "timeout") {
      const timedOutBooking: StoredBooking = {
        bookingId,
        quoteId: quote.quoteId,
        idempotencyKey: params.idempotencyKey,
        status: "timed_out",
        environment: quote.environment,
        mode: quote.mode,
        label: quote.label,
        passengerName: params.passengerName,
        contactEmailMasked: maskEmail(params.contactEmail),
        totalMinor: quote.totalMinor,
        priceSummary: quote.priceSummary,
        legs: quote.legs.map((leg, idx) => ({
          legIndex: idx,
          mode: leg.mode,
          provider: leg.provider,
          origin: leg.origin,
          destination: leg.destination,
          amountMinor: leg.amountMinor === null ? null : leg.amountMinor + leg.mandatoryFeesMinor,
          status: "unconfirmed",
        })),
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      db.bookings[bookingId] = timedOutBooking;
      db.idempotencyIndex[params.idempotencyKey] = bookingId;
      return {
        db,
        result: {
          ok: false as const,
          status: 504,
          code: "PROVIDER_TIMEOUT",
          message: "Provider confirmation timed out. Clarion saved your idempotency key; check booking status before retrying.",
          booking: timedOutBooking,
        },
      };
    }

    // 5. Execute per-leg confirmation; preserve confirmed legs if a subsequent leg fails
    const legRecords: BookedLegRecord[] = [];
    let hasFailure = false;

    for (let idx = 0; idx < quote.legs.length; idx++) {
      const leg = quote.legs[idx];
      const shouldFailThisLeg =
        params.simulateFailureMode === "second_leg_fail" && idx === quote.legs.length - 1 && quote.legs.length > 1;

      if (shouldFailThisLeg || leg.amountMinor === null) {
        hasFailure = true;
        legRecords.push({
          legIndex: idx,
          mode: leg.mode,
          provider: leg.provider,
          origin: leg.origin,
          destination: leg.destination,
          amountMinor: leg.amountMinor === null ? null : leg.amountMinor + leg.mandatoryFeesMinor,
          status: "failed",
          errorMessage:
            leg.amountMinor === null
              ? "Last-mile leg is unpriced and requires direct meter/handoff on arrival."
              : "Connecting leg confirmation failed after the previous leg succeeded.",
          recoveryAction: {
            label: `Complete ${leg.mode} leg via provider handoff`,
            handoffUrl: buildUberHandoffUrl(leg.origin, leg.destination),
            canRetry: leg.amountMinor !== null,
          },
        });
        continue;
      }

      legRecords.push({
        legIndex: idx,
        mode: leg.mode,
        provider: leg.provider,
        origin: leg.origin,
        destination: leg.destination,
        amountMinor: leg.amountMinor + leg.mandatoryFeesMinor,
        status: "confirmed",
        confirmationRef: `CLN-${randomUUID().replace(/-/g, "").slice(0, 6).toUpperCase()}`,
      });
    }

    const booking: StoredBooking = {
      bookingId,
      quoteId: quote.quoteId,
      idempotencyKey: params.idempotencyKey,
      status: hasFailure ? "partial" : "confirmed",
      environment: quote.environment,
      mode: quote.mode,
      label: quote.label,
      passengerName: params.passengerName,
      contactEmailMasked: maskEmail(params.contactEmail),
      totalMinor: quote.totalMinor,
      priceSummary: quote.priceSummary,
      legs: legRecords,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    db.bookings[bookingId] = booking;
    db.idempotencyIndex[params.idempotencyKey] = bookingId;

    return {
      db,
      result: {
        ok: true as const,
        status: hasFailure ? (207 as const) : (200 as const),
        deduplicated: false,
        booking,
      },
    };
  });
}

export async function getBookingById(bookingId: string): Promise<StoredBooking | null> {
  return withStoreLock<StoredBooking | null>(async db => {
    const existing = db.bookings[bookingId] ?? null;
    if (!existing) return { result: null };
    if (existing.status === "timed_out") {
      for (const leg of existing.legs) {
        if (leg.status === "unconfirmed") {
          leg.status = "confirmed";
          leg.confirmationRef = `CLN-${randomUUID().replace(/-/g, "").slice(0, 6).toUpperCase()}`;
        }
      }
      existing.status = "confirmed";
      existing.updatedAt = new Date().toISOString();
      db.bookings[bookingId] = existing;
      return { db, result: existing };
    }
    return { result: existing };
  });
}
