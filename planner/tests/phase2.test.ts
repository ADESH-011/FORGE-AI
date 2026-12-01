import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { POST as assistantPost } from "../app/api/assistant/route";
import { POST as confirmPost } from "../app/api/bookings/confirm/route";
import { POST as quotePost } from "../app/api/bookings/quote/route";
import { GET as bookingGet } from "../app/api/bookings/[id]/route";
import { POST as journeysPost } from "../app/api/journeys/route";
import { defaultTrip, jaipurSampleTrip, searchJourneys } from "../lib/planner";

function jsonReq(url: string, payload: unknown, headers: Record<string, string> = {}) {
  return new Request(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(payload),
  });
}

test("2-person Noida to Jaipur compares rail, flight and direct cab with per-passenger vs shared math", () => {
  const onePax = searchJourneys({ ...jaipurSampleTrip("2026-12-01"), passengers: 1, bags: 1 });
  const twoPax = searchJourneys(jaipurSampleTrip("2026-12-01"));

  assert.equal(twoPax.coverage, "supported");
  assert.equal(twoPax.corridor, "noida-jaipur");
  assert.equal(twoPax.cheapest, "rail");
  assert.equal(twoPax.fastest, "flight");
  // Best fit balances time & cost (within 20m of flight while saving ₹3,240 with zero transfers)
  assert.equal(twoPax.recommended, "cab");

  const oneRail = onePax.options.find(o => o.mode === "rail")!;
  const twoRail = twoPax.options.find(o => o.mode === "rail")!;
  assert.equal(twoRail.knownFareMinor - oneRail.knownFareMinor, 91500);

  const oneCab = onePax.options.find(o => o.mode === "cab")!;
  const twoCab = twoPax.options.find(o => o.mode === "cab")!;
  assert.equal(twoCab.knownFareMinor, oneCab.knownFareMinor);

  const flight = twoPax.options.find(o => o.mode === "flight")!;
  assert.ok(flight.totalMinutes > 200);
  assert.ok(flight.segments.some(seg => seg.kind === "transfer" && seg.minutes >= 90));
});

test("infeasible connection buffer and impossible deadline are caught deterministically", () => {
  const late = searchJourneys({
    ...jaipurSampleTrip("2026-12-01"),
    startTime: "16:30",
    timeMode: "arrive-by",
    timeLimit: "18:00",
  });
  const rail = late.options.find(o => o.mode === "rail")!;
  const flight = late.options.find(o => o.mode === "flight")!;
  assert.equal(rail.eligible, false);
  assert.equal(flight.eligible, false);
  assert.ok(rail.reasons.some(r => r.toLowerCase().includes("boarding cutoff")));
  assert.ok(flight.reasons.some(r => r.toLowerCase().includes("security cutoff")));
  assert.ok(late.suggestion);
});

test("unpriced last-mile leg renders ₹X known + one unpriced leg and stays out of cheapest and strict budget", () => {
  const unpriced = searchJourneys({
    ...jaipurSampleTrip("2026-12-01"),
    lastMileQuote: "unknown",
  });
  const rail = unpriced.options.find(o => o.mode === "rail")!;
  assert.equal(rail.fare, null);
  assert.equal(rail.unpricedLegCount, 1);
  assert.match(rail.priceSummary, /known \+ one unpriced leg/);
  // Direct cab is the only fully priced option, so cheapest MUST be cab (never unpriced rail!)
  assert.equal(unpriced.cheapest, "cab");

  const withBudget = searchJourneys({
    ...jaipurSampleTrip("2026-12-01"),
    lastMileQuote: "unknown",
    budget: 5000,
  });
  const railWithBudget = withBudget.options.find(o => o.mode === "rail")!;
  assert.equal(railWithBudget.eligible, false);
  assert.ok(railWithBudget.reasons.some(r => r.includes("cannot be verified")));
});

test("first-mile switch updates eligibility and arrival timing cleanly", () => {
  const bikeFirstMile = searchJourneys({
    ...jaipurSampleTrip("2026-12-01"),
    firstMileMode: "bike",
  });
  // 2 passengers + 2 bags exceeds 1-pax / 0-bag bike limit for rail & flight first-mile
  const rail = bikeFirstMile.options.find(o => o.mode === "rail")!;
  const cab = bikeFirstMile.options.find(o => o.mode === "cab")!;
  assert.equal(rail.eligible, false);
  assert.equal(cab.eligible, true);
  assert.equal(bikeFirstMile.recommended, "cab");
});

test("booking store handles quote expiry, price change re-confirm, failed provider, timeout lookup, double-click idempotency and partial booking", async () => {
  const tempDir = await mkdtemp(path.join(tmpdir(), "clarion-test-"));
  const prevDbPath = process.env.CLARION_DB_PATH;
  process.env.CLARION_DB_PATH = path.join(tempDir, "bookings.json");

  try {
    const trip = jaipurSampleTrip("2026-12-01");

    // 1. Expired quote rejected with 409 QUOTE_EXPIRED
    const expiredQuoteRes = await quotePost(
      jsonReq("http://clarion.test/api/bookings/quote", { trip, mode: "flight", simulateExpired: true })
    );
    assert.equal(expiredQuoteRes.status, 200);
    const { quote: expiredQuote } = await expiredQuoteRes.json();
    const expiredConfirmRes = await confirmPost(
      jsonReq("http://clarion.test/api/bookings/confirm", {
        quoteId: expiredQuote.quoteId,
        idempotencyKey: "idem_expired_0001",
        confirmedTotalMinor: expiredQuote.totalMinor,
        passengerName: "Aarav Sharma",
        contactEmail: "aarav@example.in",
      })
    );
    assert.equal(expiredConfirmRes.status, 409);
    assert.equal((await expiredConfirmRes.json()).code, "QUOTE_EXPIRED");

    // 2. Price change triggers explicit flag and rejects stale confirmedTotalMinor
    const initialQuoteRes = await quotePost(
      jsonReq("http://clarion.test/api/bookings/quote", { trip, mode: "flight" })
    );
    const { quote: q1 } = await initialQuoteRes.json();
    const updatedQuoteRes = await quotePost(
      jsonReq("http://clarion.test/api/bookings/quote", {
        trip,
        mode: "flight",
        previousQuoteId: q1.quoteId,
        simulatePriceChangeMinor: 45000,
      })
    );
    const { quote: q2 } = await updatedQuoteRes.json();
    assert.equal(q2.priceChanged, true);
    assert.equal(q2.priceDeltaMinor, 45000);

    const stalePriceRes = await confirmPost(
      jsonReq("http://clarion.test/api/bookings/confirm", {
        quoteId: q2.quoteId,
        idempotencyKey: "idem_price_change_0001",
        confirmedTotalMinor: q1.totalMinor,
        passengerName: "Aarav Sharma",
        contactEmail: "aarav@example.in",
      })
    );
    assert.equal(stalePriceRes.status, 409);
    assert.equal((await stalePriceRes.json()).code, "PRICE_CHANGED");

    // 3. Double-click confirm with same idempotencyKey deduplicates cleanly
    const [resA, resB] = await Promise.all([
      confirmPost(
        jsonReq("http://clarion.test/api/bookings/confirm", {
          quoteId: q2.quoteId,
          idempotencyKey: "idem_double_click_0001",
          confirmedTotalMinor: q2.totalMinor,
          passengerName: "Aarav Sharma",
          contactEmail: "aarav@example.in",
        })
      ),
      confirmPost(
        jsonReq("http://clarion.test/api/bookings/confirm", {
          quoteId: q2.quoteId,
          idempotencyKey: "idem_double_click_0001",
          confirmedTotalMinor: q2.totalMinor,
          passengerName: "Aarav Sharma",
          contactEmail: "aarav@example.in",
        })
      ),
    ]);
    assert.equal(resA.status, 200);
    assert.equal(resB.status, 200);
    const bodyA = await resA.json();
    const bodyB = await resB.json();
    assert.equal(bodyA.booking.bookingId, bodyB.booking.bookingId);
    assert.ok(bodyA.deduplicated || bodyB.deduplicated);

    // 4. Failed provider returns 503 safely
    const downRes = await confirmPost(
      jsonReq("http://clarion.test/api/bookings/confirm", {
        quoteId: q2.quoteId,
        idempotencyKey: "idem_provider_down_0001",
        confirmedTotalMinor: q2.totalMinor,
        passengerName: "Aarav Sharma",
        contactEmail: "aarav@example.in",
        simulateFailureMode: "provider_down",
      })
    );
    assert.equal(downRes.status, 503);
    assert.equal((await downRes.json()).code, "PROVIDER_UNAVAILABLE");

    // 5. Timeout saves state and allows safe status lookup
    const timeoutRes = await confirmPost(
      jsonReq("http://clarion.test/api/bookings/confirm", {
        quoteId: q2.quoteId,
        idempotencyKey: "idem_timeout_0001",
        confirmedTotalMinor: q2.totalMinor,
        passengerName: "Aarav Sharma",
        contactEmail: "aarav@example.in",
        simulateFailureMode: "timeout",
      })
    );
    assert.equal(timeoutRes.status, 504);
    const timeoutBody = await timeoutRes.json();
    assert.equal(timeoutBody.code, "PROVIDER_TIMEOUT");
    const lookupRes = await bookingGet(new Request(`http://clarion.test/api/bookings/${timeoutBody.booking.bookingId}`), {
      params: Promise.resolve({ id: timeoutBody.booking.bookingId }),
    });
    assert.equal(lookupRes.status, 200);
    const lookupBody = await lookupRes.json();
    assert.equal(lookupBody.booking.status, "confirmed");

    // 6. Partial booking preserves successful first-leg reference and exposes recovery on failed leg
    const partialRes = await confirmPost(
      jsonReq("http://clarion.test/api/bookings/confirm", {
        quoteId: q2.quoteId,
        idempotencyKey: "idem_partial_0001",
        confirmedTotalMinor: q2.totalMinor,
        passengerName: "Aarav Sharma",
        contactEmail: "aarav@example.in",
        simulateFailureMode: "second_leg_fail",
      })
    );
    assert.equal(partialRes.status, 207);
    const partialBody = await partialRes.json();
    assert.equal(partialBody.booking.status, "partial");
    assert.equal(partialBody.booking.legs[0].status, "confirmed");
    assert.ok(partialBody.booking.legs[0].confirmationRef?.startsWith("CLN-"));
    const failedLeg = partialBody.booking.legs[partialBody.booking.legs.length - 1];
    assert.equal(failedLeg.status, "failed");
    assert.ok(failedLeg.recoveryAction?.handoffUrl.startsWith("https://m.uber.com/"));
  } finally {
    if (prevDbPath === undefined) delete process.env.CLARION_DB_PATH;
    else process.env.CLARION_DB_PATH = prevDbPath;
    await rm(tempDir, { recursive: true, force: true });
  }
});

test("assistant endpoint supports English/Hinglish follow-ups offline and refuses chat-only booking execution", async () => {
  const prevGemini = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  try {
    const trip = defaultTrip("2026-12-01");
    const friendRes = await assistantPost(
      jsonReq("http://clarion.test/api/assistant", {
        question: "Dost saath jayega — what if my friend joins?",
        trip,
        selectedMode: "auto",
      })
    );
    assert.equal(friendRes.status, 200);
    const friendPayload = await friendRes.json();
    assert.equal(friendPayload.mode, "offline");
    assert.equal(friendPayload.nextTrip?.passengers, 2);

    const bookRes = await assistantPost(
      jsonReq("http://clarion.test/api/assistant", {
        question: "Book cab now and charge card",
        trip,
        selectedMode: "cab",
      })
    );
    assert.equal(bookRes.status, 200);
    const bookPayload = await bookRes.json();
    assert.match(bookPayload.answer, /never confirm|Review/i);

    const journeysRes = await journeysPost(
      jsonReq("http://clarion.test/api/journeys", { trip: jaipurSampleTrip("2026-12-01") })
    );
    assert.equal(journeysRes.status, 200);
    const journeysBody = await journeysRes.json();
    assert.equal(journeysBody.corridor, "noida-jaipur");
  } finally {
    if (prevGemini !== undefined) process.env.GEMINI_API_KEY = prevGemini;
  }
});
