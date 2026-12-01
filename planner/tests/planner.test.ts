import assert from "node:assert/strict";
import test from "node:test";
import { defaultTrip, DESTINATION, formatFare, formatTime, ORIGIN, searchJourneys } from "../lib/planner";
import { parseTrip } from "../lib/parse-trip";
import { tripSchema } from "../lib/schema";
import { POST } from "../app/api/journeys/route";

const sample = defaultTrip("2026-12-01");

test("normal Delhi trip has labelled, per-vehicle totals and consistent timestamps", () => {
  const result = searchJourneys(sample, new Date("2026-12-01T00:00:00Z"));
  assert.equal(result.coverage, "supported");
  assert.deepEqual(result.options.map(r => [r.mode, r.fare, formatTime(r.pickup), formatTime(r.arrival), r.totalMinutes]),
    [["bike", 95, "09:00", "09:23", 23], ["cab", 240, "09:05", "09:28", 28], ["auto", 150, "09:03", "09:33", 33]]);
  for (const option of result.options) {
    assert.equal(option.transfers, 0);
    assert.equal(option.leg.currency, "INR");
    assert.equal(option.leg.environment, "demo");
    assert.equal(option.leg.basis, "vehicle");
    assert.equal(option.leg.bookingCapability, "none");
    assert.equal(option.leg.retrievedAt, "2026-12-01T00:00:00.000Z");
    assert.equal(option.leg.departure.slice(-6), "+05:30");
    assert.equal(option.waitMinutes + option.rideMinutes, option.totalMinutes);
  }
  assert.equal(formatFare(95), "₹95");
});

test("friend joins, makes the bike ineligible, and keeps cab fare at 240", () => {
  const before = searchJourneys(sample);
  const after = searchJourneys({ ...sample, passengers: 2, timeMode: "arrive-by", timeLimit: "09:30" });
  assert.deepEqual(after.options.filter(r => r.eligible).map(r => r.mode), ["cab"]);
  assert.equal(after.recommended, "cab");
  assert.equal(after.options[0].fare, 240);
  assert.match(after.options.find(ride => ride.mode === "bike")!.reasons.join(" "), /Seats 1/);
  assert.equal(before.trip.passengers, 1);
  assert.equal(before.options[0].eligible, true);
});

test("two-person balanced, cheapest and fastest selections use eligible results and actual figures", () => {
  const trip = { ...sample, passengers: 2 };
  const result = searchJourneys(trip);
  assert.equal(result.recommended, "auto");
  assert.equal(result.cheapest, "auto");
  assert.equal(result.fastest, "cab");
  assert.match(result.explanation, /₹90/);
  assert.match(result.explanation, /5 min later/);
  assert.deepEqual(searchJourneys({ ...trip, priority: "fastest" }).options.map(ride => ride.mode), ["cab", "auto", "bike"]);
  assert.equal(searchJourneys({ ...trip, priority: "fastest" }).recommended, "cab");
  assert.equal(searchJourneys({ ...trip, priority: "cheapest" }).recommended, "auto");
});

test("deadline selects by pickup or arrival and reports smallest feasible relaxation", () => {
  const impossible = searchJourneys({ ...sample, timeMode: "arrive-by", timeLimit: "09:22" });
  assert.equal(impossible.recommended, null);
  assert.match(impossible.suggestion ?? "", /09:23 \(1 min later\)/);
  const depart = searchJourneys({ ...sample, timeMode: "depart-by", timeLimit: "09:02" });
  assert.deepEqual(depart.options.filter(r => r.eligible).map(r => r.mode), ["bike"]);
  const equal = searchJourneys({ ...sample, timeMode: "arrive-by", timeLimit: "09:23" });
  assert.equal(equal.recommended, "bike");
});

test("dates stay in India across midnight and an explicit next-day deadline works", () => {
  const sameDay = { ...sample, startTime: "23:50", timeMode: "arrive-by" as const, timeLimit: "00:15" };
  const revised = searchJourneys({ ...sameDay, limitDayOffset: 1 });
  assert.equal(revised.options[0].arrival, "2026-12-02T00:13:00+05:30");
  assert.equal(searchJourneys(sameDay).recommended, null);
  assert.equal(revised.recommended, "bike");
});

test("strict party budget is inclusive at the paise boundary", () => {
  const denied = searchJourneys({ ...sample, passengers: 2, budget: 149.99 });
  assert.equal(denied.recommended, null);
  assert.match(denied.suggestion ?? "", /₹150/);
  assert.equal(searchJourneys({ ...sample, passengers: 2, budget: 150 }).recommended, "auto");
});

test("baggage and unverified step-free access constrain eligibility", () => {
  const baggage = searchJourneys({ ...sample, bags: 2 });
  assert.equal(baggage.recommended, "cab");
  const access = searchJourneys({ ...sample, stepFree: true });
  assert.equal(access.fastest, null);
  assert.ok(access.options.every(ride => ride.reasons.some(reason => reason.includes("unverified"))));
  assert.match(access.suggestion ?? "", /provider/);
});

test("ambiguous or unsupported endpoint never picks up demo fares", () => {
  assert.equal(searchJourneys({ ...sample, from: "NDLS" }).coverage, "clarify");
  assert.equal(searchJourneys({ ...sample, to: "IHC" }).coverage, "clarify");
  const unsupported = searchJourneys({ ...sample, from: "Mumbai Central", to: "Gateway of India" });
  assert.equal(unsupported.coverage, "unsupported");
  assert.deepEqual(unsupported.options, []);
  assert.equal(searchJourneys({ ...sample, from: "AJMERI GATE", to: "IHC Gate 3" }).coverage, "supported");
});

test("English prompt parses passengers, gates, arrival and a rupee budget", () => {
  const parsed = parseTrip("Two people from Ajmeri Gate to India Habitat Centre, Gate 3, arrive by 09:30 under ₹250", sample);
  assert.equal(parsed.understood, true);
  assert.equal(parsed.trip.passengers, 2);
  assert.equal(parsed.trip.budget, 250);
  assert.equal(parsed.trip.timeMode, "arrive-by");
  assert.equal(parsed.trip.timeLimit, "09:30");
  assert.equal(searchJourneys(parsed.trip).recommended, "cab");
});

test("Hinglish prompt parses endpoints, passengers and local time", () => {
  const withPeople = parseTrip("do log, 9:30 baje tak pahunchna hai", sample);
  assert.equal(withPeople.trip.passengers, 2);
  assert.equal(withPeople.trip.timeLimit, "09:30");
  const endpoints = parseTrip("Ajmeri Gate se IHC Gate 3 tak", sample);
  assert.equal(searchJourneys(endpoints.trip).coverage, "supported");
  const revised = parseTrip("What if my friend joins?", sample);
  assert.equal(revised.trip.passengers, 2);
  assert.equal(sample.passengers, 1);
});

test("English or Hinglish input does not invent unsupported endpoints or invalid times", () => {
  const other = parseTrip("From Mumbai to Pune for two people", sample);
  assert.equal(other.trip.passengers, 2);
  assert.equal(searchJourneys(other.trip).coverage, "unsupported");
  assert.equal(parseTrip("arrive by 35:99", sample).understood, false);
  assert.equal(parseTrip("Tell me a joke", sample).understood, false);
  assert.equal(parseTrip("up to 200", sample).trip.from, ORIGIN);
  assert.equal(parseTrip("up to 200", sample).trip.to, DESTINATION);
});

test("server validation rejects invalid calendar dates, fractional capacity and malformed budgets", () => {
  for (const change of [{ date: "2026-02-30" }, { passengers: 1.5 }, { budget: -1 }, { budget: 2.455 }, { bags: 13 }, { timeLimit: "24:00" }, { unexpected: true }]) {
    assert.equal(tripSchema.safeParse({ ...sample, ...change }).success, false);
  }
  assert.equal(tripSchema.safeParse({ ...sample, budget: 149.99 }).success, true);
});

const req = (body: string, contentType = "application/json") => new Request("http://localhost/api/journeys", {
  method: "POST", body, headers: { "content-type": contentType },
});

test("normal route uses the demo adapter and all invalid input receives a clear error", async () => {
  const ok = await POST(req(JSON.stringify({ trip: sample })));
  assert.equal(ok.status, 200);
  assert.equal((await ok.json()).options.length, 3);
  assert.equal((await POST(req(JSON.stringify({ trip: { ...sample, passengers: 0 } })))).status, 422);
  assert.equal((await POST(req("not json"))).status, 400);
  assert.equal((await POST(req("x".repeat(8500)))).status, 413);
  assert.equal((await POST(req("x", "text/plain"))).status, 415);
});

test("a busy session receives a retry window while another session can search", async () => {
  const body = JSON.stringify({ trip: sample });
  const first = await POST(req(body));
  const cookie = first.headers.get("set-cookie")?.split(";")[0];
  assert.ok(cookie);
  let last = first;
  for (let i = 1; i < 46; i++) {
    const same = req(body);
    same.headers.set("cookie", cookie);
    last = await POST(same);
  }
  assert.equal(last.status, 429);
  assert.ok(Number(last.headers.get("retry-after")) > 0);
  assert.equal((await POST(req(body))).status, 200);
});

test("partial edits and unsupported Hinglish routes preserve user-provided endpoints", () => {
  const fromMumbai = parseTrip("two people from Mumbai", sample);
  assert.equal(fromMumbai.trip.from, "Mumbai");
  assert.equal(fromMumbai.trip.to, DESTINATION);
  const toMumbai = parseTrip("to Mumbai", sample);
  assert.equal(toMumbai.trip.to, "Mumbai");
  const unsupported = parseTrip("Mumbai se Pune jaana hai, do log", sample);
  assert.equal(searchJourneys(unsupported.trip).coverage, "unsupported");
  const local = parseTrip("kal do log Ajmeri Gate se IHC Gate 3 tak", sample);
  assert.equal(searchJourneys(local.trip).coverage, "supported");
  assert.equal(local.trip.passengers, 2);
});
