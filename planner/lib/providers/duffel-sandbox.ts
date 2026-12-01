export interface SandboxFlightOffer {
  offerId: string;
  provider: string;
  carrierName: string;
  environment: "sandbox" | "demo";
  originAirport: string;
  destinationAirport: string;
  departureIso: string;
  arrivalIso: string;
  durationMinutes: number;
  baseFarePerPassengerPaise: number;
  taxesPerPassengerPaise: number;
  totalAmountPaise: number;
  currency: "INR";
  expiresAt: string;
  retrievedAt: string;
  termsSummary: string;
}

export interface SandboxOrderResult {
  ok: boolean;
  status: "confirmed" | "failed" | "timed_out";
  bookingReference?: string;
  providerOrderId?: string;
  errorCode?: string;
  message?: string;
}

const DUFFEL_BASE = "https://api.duffel.com";
const DUFFEL_VERSION = "v2";

function getSandboxToken(): { token: string | null; blockedReason?: string } {
  const raw = process.env.DUFFEL_TEST_ACCESS_TOKEN?.trim() || "";
  if (!raw) return { token: null };
  const liveAllowed = process.env.CLARION_ENABLE_LIVE_BOOKINGS === "true";
  if (!raw.startsWith("duffel_test_") && !liveAllowed) {
    return {
      token: null,
      blockedReason: "Live Duffel tokens are blocked while CLARION_ENABLE_LIVE_BOOKINGS is disabled.",
    };
  }
  return { token: raw };
}

function parseIsoDurationMinutes(iso: string | undefined, fallback: number): number {
  if (!iso) return fallback;
  const hMatch = iso.match(/(\d+)H/);
  const mMatch = iso.match(/(\d+)M/);
  const h = hMatch ? Number(hMatch[1]) : 0;
  const m = mMatch ? Number(mMatch[1]) : 0;
  const total = h * 60 + m;
  return total > 0 ? total : fallback;
}

function toInrPaise(amountStr: string, currency: string): number {
  const num = Number(amountStr);
  if (!Number.isFinite(num) || num <= 0) return 0;
  if (currency === "INR") return Math.round(num * 100);
  if (currency === "USD") return Math.round(num * 85 * 100);
  if (currency === "EUR" || currency === "GBP") return Math.round(num * 100 * 100);
  return Math.round(num * 100);
}

/**
 * Searches Duffel sandbox test inventory (`POST /air/offer_requests`) when a
 * `duffel_test_` token is configured, or falls back to a clearly marked simulated offer.
 */
export async function searchDuffelSandboxOffers(params: {
  originAirport: string;
  destinationAirport: string;
  departureDate: string;
  passengers: number;
}): Promise<SandboxFlightOffer | null> {
  const { token } = getSandboxToken();
  if (!token) return null;

  try {
    const passengerSlots = Array.from({ length: Math.min(9, params.passengers) }, () => ({ type: "adult" }));
    const res = await fetch(`${DUFFEL_BASE}/air/offer_requests?return_offers=true`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Duffel-Version": DUFFEL_VERSION,
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        data: {
          slices: [
            {
              origin: params.originAirport,
              destination: params.destinationAirport,
              departure_date: params.departureDate,
            },
          ],
          passengers: passengerSlots,
          cabin_class: "economy",
          max_connections: 0,
        },
      }),
      signal: AbortSignal.timeout(7000),
    });

    if (!res.ok) return null;
    const payload = (await res.json()) as {
      data?: {
        offers?: Array<{
          id: string;
          total_amount: string;
          total_currency: string;
          base_amount?: string;
          tax_amount?: string;
          expires_at?: string;
          owner?: { name?: string };
          slices?: Array<{
            duration?: string;
            segments?: Array<{ departing_at?: string; arriving_at?: string }>;
          }>;
        }>;
      };
    };

    const offer = payload.data?.offers?.[0];
    const seg = offer?.slices?.[0]?.segments?.[0];
    if (!offer || !seg?.departing_at || !seg?.arriving_at) return null;

    const totalPaise = toInrPaise(offer.total_amount, offer.total_currency);
    const taxPaise = offer.tax_amount ? toInrPaise(offer.tax_amount, offer.total_currency) : Math.round(totalPaise * 0.14);
    const basePaise = totalPaise - taxPaise;
    const perPaxBase = Math.max(0, Math.round(basePaise / Math.max(1, params.passengers)));
    const perPaxTax = Math.max(0, Math.round(taxPaise / Math.max(1, params.passengers)));

    return {
      offerId: offer.id,
      provider: `Duffel Test Mode (${offer.owner?.name ?? "Duffel Airways"})`,
      carrierName: offer.owner?.name ?? "Duffel Airways",
      environment: "sandbox",
      originAirport: params.originAirport,
      destinationAirport: params.destinationAirport,
      departureIso: seg.departing_at,
      arrivalIso: seg.arriving_at,
      durationMinutes: parseIsoDurationMinutes(offer.slices?.[0]?.duration, 55),
      baseFarePerPassengerPaise: perPaxBase,
      taxesPerPassengerPaise: perPaxTax,
      totalAmountPaise: totalPaise,
      currency: "INR",
      expiresAt: offer.expires_at ?? new Date(Date.now() + 15 * 60_000).toISOString(),
      retrievedAt: new Date().toISOString(),
      termsSummary: "Duffel sandbox test offer (no real ticket or payment). Refund/change policy follows Duffel Airways ZZ test rules.",
    };
  } catch {
    return null;
  }
}

export async function refreshDuffelSandboxOffer(offerId: string): Promise<{
  ok: boolean;
  amountPaise?: number;
  expiresAt?: string;
  reason?: string;
}> {
  const { token, blockedReason } = getSandboxToken();
  if (blockedReason) return { ok: false, reason: blockedReason };
  if (!token || !offerId.startsWith("off_")) {
    return { ok: false, reason: "sandbox_unconfigured" };
  }

  try {
    const res = await fetch(`${DUFFEL_BASE}/air/offers/${encodeURIComponent(offerId)}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Duffel-Version": DUFFEL_VERSION,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return { ok: false, reason: `duffel_${res.status}` };
    const payload = (await res.json()) as {
      data?: { total_amount?: string; total_currency?: string; expires_at?: string };
    };
    if (!payload.data?.total_amount) return { ok: false, reason: "missing_amount" };
    return {
      ok: true,
      amountPaise: toInrPaise(payload.data.total_amount, payload.data.total_currency ?? "INR"),
      expiresAt: payload.data.expires_at,
    };
  } catch {
    return { ok: false, reason: "timeout" };
  }
}

export async function lookupDuffelSandboxOrder(orderId: string): Promise<SandboxOrderResult> {
  const { token, blockedReason } = getSandboxToken();
  if (blockedReason) return { ok: false, status: "failed", errorCode: "LIVE_BLOCKED", message: blockedReason };
  if (!token || !orderId.startsWith("ord_")) {
    return { ok: false, status: "failed", errorCode: "UNAVAILABLE", message: "No remote Duffel test order exists for local simulated bookings." };
  }

  try {
    const res = await fetch(`${DUFFEL_BASE}/air/orders/${encodeURIComponent(orderId)}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Duffel-Version": DUFFEL_VERSION,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return { ok: false, status: "failed", errorCode: `DUFFEL_${res.status}` };
    const payload = (await res.json()) as { data?: { id?: string; booking_reference?: string } };
    return {
      ok: true,
      status: "confirmed",
      providerOrderId: payload.data?.id,
      bookingReference: payload.data?.booking_reference,
    };
  } catch {
    return { ok: false, status: "timed_out", errorCode: "TIMEOUT", message: "Order status lookup timed out." };
  }
}
