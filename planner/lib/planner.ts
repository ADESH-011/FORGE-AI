import {
  DESTINATION,
  JAIPUR_CORRIDOR,
  JAIPUR_DESTINATION,
  JAIPUR_ORIGIN,
  localDemoProvider,
  NOIDA_FIRST_MILE_OPTIONS,
  ORIGIN,
  ZONE,
  type DemoRide,
  type Mode,
} from "./providers/local-demo";
import type { SandboxFlightOffer } from "./providers/duffel-sandbox";
import type { RouteEstimate } from "./providers/google-routes";

export { ORIGIN, DESTINATION, JAIPUR_ORIGIN, JAIPUR_DESTINATION, ZONE };
export type { Mode };
export type FirstMileMode = "auto" | "cab" | "bike";

export interface TripInput {
  from: string;
  to: string;
  date: string;
  startTime: string;
  timeMode: "depart-by" | "arrive-by";
  timeLimit: string | null;
  /** An explicit next-day deadline. Without it the deadline is on the trip date. */
  limitDayOffset?: 0 | 1;
  passengers: number;
  bags: number;
  budget: number | null;
  stepFree: boolean;
  priority: "best" | "cheapest" | "fastest";
  firstMileMode?: FirstMileMode;
  lastMileQuote?: "known" | "unknown";
}

export interface TimelineSegment {
  kind: "wait" | "ride" | "transfer" | "rail" | "flight";
  label: string;
  minutes: number;
  detail?: string;
}

export interface JourneyLeg {
  environment: "demo" | "sandbox" | "estimated" | "live";
  priceType: "sample" | "exact" | "range" | "estimated" | "unknown";
  provider: string;
  mode: Mode | "transfer";
  origin: string;
  destination: string;
  departure: string;
  arrival: string;
  zone: string;
  capacity: number;
  bagCapacity: number;
  baggageAssumption: string;
  basis: "vehicle" | "per_passenger" | "flat";
  amountMinor: number | null;
  currency: "INR";
  mandatoryFeesMinor: number;
  source: string;
  retrievedAt: string;
  expiresAt: string | null;
  bookingCapability: "none" | "handoff" | "sandbox" | "live";
  termsSummary?: string;
  offerId?: string;
}

export interface JourneyOption {
  id: string;
  mode: Mode;
  label: string;
  /** Display amount in rupees when fully priced; null if any leg is unpriced. */
  fare: number | null;
  knownFareMinor: number;
  unpricedLegCount: number;
  priceSummary: string;
  pickup: string;
  arrival: string;
  waitMinutes: number;
  rideMinutes: number;
  totalMinutes: number;
  transfers: number;
  eligible: boolean;
  reasons: string[];
  capacity: number;
  bagCapacity: number;
  leg: JourneyLeg;
  legs: JourneyLeg[];
  segments: TimelineSegment[];
}

export interface JourneyResult {
  corridor?: "delhi-local" | "noida-jaipur" | "unsupported";
  dataNotice?: string;
  trip: TripInput;
  coverage: "supported" | "clarify" | "unsupported";
  options: JourneyOption[];
  recommended: Mode | null;
  cheapest: Mode | null;
  fastest: Mode | null;
  explanation: string;
  suggestion: string | null;
}

export interface LiveEnrichment {
  googleDriveEstimate?: RouteEstimate | null;
  duffelFlightOffer?: SandboxFlightOffer | null;
}

const localDate = new Intl.DateTimeFormat("en-CA", { timeZone: ZONE, year: "numeric", month: "2-digit", day: "2-digit" });
const localTime = new Intl.DateTimeFormat("en-GB", { timeZone: ZONE, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const currency = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 0, maximumFractionDigits: 2 });

export const formatTime = (iso: string) => localTime.format(new Date(iso));
export const formatFare = (amount: number) => currency.format(amount);
export const todayInIndia = (now = new Date()) => localDate.format(now);

export function defaultTrip(date = todayInIndia()): TripInput {
  return {
    from: ORIGIN,
    to: DESTINATION,
    date,
    startTime: "09:00",
    timeMode: "depart-by",
    timeLimit: null,
    passengers: 1,
    bags: 0,
    budget: null,
    stepFree: false,
    priority: "best",
  };
}

export function jaipurSampleTrip(date = todayInIndia()): TripInput {
  return {
    from: JAIPUR_ORIGIN,
    to: JAIPUR_DESTINATION,
    date,
    startTime: "09:00",
    timeMode: "depart-by",
    timeLimit: null,
    passengers: 2,
    bags: 2,
    budget: null,
    stepFree: false,
    priority: "best",
    firstMileMode: "cab",
    lastMileQuote: "known",
  };
}

export function buildUberHandoffUrl(from: string, to: string): string {
  const params = new URLSearchParams({
    action: "setPickup",
    pickup: "my_location",
    "pickup[nickname]": from.slice(0, 80),
    "pickup[formatted_address]": from.slice(0, 160),
    "dropoff[nickname]": to.slice(0, 80),
    "dropoff[formatted_address]": to.slice(0, 160),
  });
  return `https://m.uber.com/ul/?${params.toString()}`;
}

const normalize = (address: string) => address.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const originAliases = [ORIGIN, "Ajmeri Gate, New Delhi Railway Station", "Ajmeri Gate", "New Delhi Station Ajmeri Gate", "NDLS Ajmeri Gate"];
const destinationAliases = [DESTINATION, "India Habitat Center Gate 3", "Habitat Centre Gate 3", "Habitat Center Gate 3", "IHC Gate 3", "India Habitat Centre Gate No 3", "India Habitat Centre Gate 3 Lodhi Road"];
const jaipurOriginAliases = [JAIPUR_ORIGIN, "Sector 62, Noida", "Sector 62 Noida", "Noida Sec 62", "Noida 62"];
const jaipurDestAliases = [JAIPUR_DESTINATION, "C Scheme Jaipur", "C-Scheme Jaipur", "C Scheme, Jaipur", "Central Scheme Jaipur"];

const matches = (value: string, aliases: string[]) => aliases.some(alias => normalize(value) === normalize(alias));

function detectCorridor(trip: TripInput): {
  corridor: "delhi-local" | "noida-jaipur" | "unsupported";
  coverage: JourneyResult["coverage"];
  explanation: string;
} {
  const from = normalize(trip.from);
  const to = normalize(trip.to);

  if (matches(from, originAliases) && matches(to, destinationAliases)) {
    return { corridor: "delhi-local", coverage: "supported", explanation: "" };
  }
  if (matches(from, jaipurOriginAliases) && matches(to, jaipurDestAliases)) {
    return { corridor: "noida-jaipur", coverage: "supported", explanation: "" };
  }
  if (!from || matches(from, ["NDLS", "New Delhi", "New Delhi Station", "New Delhi Railway Station", "New Delhi Train Station"])) {
    return { corridor: "unsupported", coverage: "clarify", explanation: "Which pickup side? The Delhi sample starts at New Delhi Railway Station, Ajmeri Gate." };
  }
  if (!to || matches(to, ["India Habitat Centre", "India Habitat Center", "Habitat Centre", "IHC"])) {
    return { corridor: "unsupported", coverage: "clarify", explanation: "Which destination gate? This sample ends outside Gate 3 of India Habitat Centre." };
  }
  if (matches(from, ["Noida", "Noida Uttar Pradesh"])) {
    return { corridor: "unsupported", coverage: "clarify", explanation: "Which Noida sector? The seeded intercity corridor starts at Noida Sector 62." };
  }
  if (matches(to, ["Jaipur", "Jaipur Rajasthan"])) {
    return { corridor: "unsupported", coverage: "clarify", explanation: "Which Jaipur neighbourhood? The seeded intercity corridor ends in C-Scheme, Jaipur." };
  }
  return {
    corridor: "unsupported",
    coverage: "unsupported",
    explanation:
      "This address pair is outside the seeded corridors. Try Ajmeri Gate → India Habitat Centre, Gate 3 or Noida Sector 62 → C-Scheme, Jaipur.",
  };
}

const minute = 60_000;
const istOffset = 330 * minute;
const toIstIso = (epoch: number) => new Date(epoch + istOffset).toISOString().slice(0, 19) + "+05:30";
const localInstant = (date: string, time: string) => Date.parse(date + "T" + time + ":00+05:30");

type Issue = { dimension: "time" | "passengers" | "bags" | "budget" | "access" | "connection"; reason: string; difference: number };

function summarizePrice(knownFareMinor: number, unpricedLegCount: number): { fare: number | null; priceSummary: string } {
  const knownText = formatFare(knownFareMinor / 100);
  if (unpricedLegCount === 0) {
    return { fare: knownFareMinor / 100, priceSummary: knownText };
  }
  const suffix = unpricedLegCount === 1 ? "one unpriced leg" : `${unpricedLegCount} unpriced legs`;
  return { fare: null, priceSummary: `${knownText} known + ${suffix}` };
}

function checkConstraints(params: {
  capacity: number;
  bagCapacity: number;
  pickup: number;
  arrival: number;
  limit: number | null;
  knownFareMinor: number;
  unpricedLegCount: number;
  trip: TripInput;
  infeasibleReason?: string | null;
}): Issue[] {
  const issues: Issue[] = [];
  if (params.infeasibleReason) {
    issues.push({ dimension: "connection", difference: 0, reason: params.infeasibleReason });
  }
  const constrainedTime = params.trip.timeMode === "arrive-by" ? params.arrival : params.pickup;
  if (params.limit !== null && constrainedTime > params.limit) {
    const difference = Math.round((constrainedTime - params.limit) / minute);
    issues.push({
      dimension: "time",
      difference,
      reason: (params.trip.timeMode === "arrive-by" ? "Arrives " : "Picks up ") + difference + " min after your limit.",
    });
  }
  if (params.trip.passengers > params.capacity) {
    issues.push({
      dimension: "passengers",
      difference: params.trip.passengers - params.capacity,
      reason: "Seats " + params.capacity + " traveller" + (params.capacity === 1 ? "" : "s") + ".",
    });
  }
  if (params.trip.bags > params.bagCapacity) {
    issues.push({
      dimension: "bags",
      difference: params.trip.bags - params.bagCapacity,
      reason: params.bagCapacity === 0 ? "No luggage capacity for this leg configuration." : "Fits up to " + params.bagCapacity + " bag" + (params.bagCapacity === 1 ? "" : "s") + ".",
    });
  }
  if (params.trip.budget !== null) {
    const budgetPaise = Math.round(params.trip.budget * 100);
    if (params.unpricedLegCount > 0) {
      issues.push({
        dimension: "budget",
        difference: 999_999,
        reason: "Strict budget cannot be verified because an unpriced leg is present.",
      });
    } else if (params.knownFareMinor > budgetPaise) {
      const difference = (params.knownFareMinor - budgetPaise) / 100;
      issues.push({ dimension: "budget", difference, reason: formatFare(difference) + " above your total budget." });
    }
  }
  if (params.trip.stepFree) {
    issues.push({ dimension: "access", difference: 0, reason: "Step-free boarding is unverified for this route." });
  }
  return issues;
}

function suggestChange(entries: { option: JourneyOption; issues: Issue[] }[], trip: TripInput): string {
  const singleFailures = entries.filter(entry => entry.issues.length === 1);
  for (const dimension of ["connection", "time", "budget", "passengers", "bags", "access"] as const) {
    const nearest = singleFailures
      .filter(entry => entry.issues[0].dimension === dimension)
      .sort((a, b) => a.issues[0].difference - b.issues[0].difference)[0];
    if (!nearest) continue;
    const { option, issues } = nearest;
    if (dimension === "connection") {
      return `Leave earlier or pick a direct cab so ${option.label.toLowerCase()} meets its transfer buffer.`;
    }
    if (dimension === "time") {
      const endpoint = trip.timeMode === "arrive-by" ? option.arrival : option.pickup;
      const nextDay = endpoint.slice(0, 10) === trip.date ? "" : " on " + endpoint.slice(0, 10);
      return "Allow " + (trip.timeMode === "arrive-by" ? "arrival" : "pickup") + " at " + formatTime(endpoint) + nextDay + " (" + issues[0].difference + " min later) for the " + option.label.toLowerCase() + ".";
    }
    if (dimension === "budget") {
      if (option.unpricedLegCount > 0) return `Choose an option with all legs priced or clear your strict budget.`;
      return "A total budget of " + formatFare(option.fare ?? 0) + " would include the " + option.label.toLowerCase() + ".";
    }
    if (dimension === "access") return "Ask the provider to verify step-free boarding before choosing a ride.";
    if (dimension === "bags") return "Switch first-mile mode or choose a cab; current capacity fits up to " + option.bagCapacity + " bags.";
    return "Switch first-mile mode or add another vehicle; this configuration seats up to " + option.capacity + " travellers.";
  }
  return "Review the limits shown for each option. More than one condition prevents a match.";
}

function explainChoice(choice: JourneyOption, other: JourneyOption | undefined): string {
  const choiceComplete = choice.unpricedLegCount === 0;
  if (!other) {
    return `${choice.label} is the only eligible option: ${choice.priceSummary}, arriving at ${formatTime(choice.arrival)} IST (${choice.totalMinutes} min, ${choice.transfers} transfer${choice.transfers === 1 ? "" : "s"}).`;
  }
  const timeDelta = choice.totalMinutes - other.totalMinutes;
  const time = timeDelta === 0 ? "arrives at the same time" : "arrives " + Math.abs(timeDelta) + " min " + (timeDelta < 0 ? "earlier" : "later");

  if (!choiceComplete || other.unpricedLegCount > 0) {
    return `${choice.label} (${choice.priceSummary}) ${time} compared with ${other.label.toLowerCase()} (${other.priceSummary}); savings claims are omitted while a leg price is unknown.`;
  }

  const fareDelta = choice.knownFareMinor - other.knownFareMinor;
  const cost = fareDelta === 0 ? "costs the same" : fareDelta < 0 ? "saves " + formatFare(-fareDelta / 100) : "costs " + formatFare(fareDelta / 100) + " more";
  return `${choice.label} ${cost} and ${time} compared with ${other.label.toLowerCase()}.`;
}

function buildDelhiLocalEntries(trip: TripInput, retrieved: Date, rides: DemoRide[], start: number, limit: number | null) {
  return rides.map(ride => {
    const pickup = start + ride.waitMinutes * minute;
    const arrival = pickup + ride.rideMinutes * minute;
    const departure = toIstIso(pickup);
    const end = toIstIso(arrival);
    const issues = checkConstraints({
      capacity: ride.capacity,
      bagCapacity: ride.bagCapacity,
      pickup,
      arrival,
      limit,
      knownFareMinor: ride.farePaise,
      unpricedLegCount: 0,
      trip,
    });
    const leg: JourneyLeg = {
      environment: "demo",
      priceType: "sample",
      provider: localDemoProvider.name,
      source: localDemoProvider.source,
      mode: ride.mode,
      origin: ORIGIN,
      destination: DESTINATION,
      departure,
      arrival: end,
      zone: ZONE,
      capacity: ride.capacity,
      bagCapacity: ride.bagCapacity,
      baggageAssumption: "Per vehicle, counting each carried luggage bag.",
      basis: "vehicle",
      amountMinor: ride.farePaise,
      currency: "INR",
      mandatoryFeesMinor: 0,
      retrievedAt: retrieved.toISOString(),
      expiresAt: null,
      bookingCapability: "none",
      termsSummary: "Sample local Delhi fare per vehicle; verify live availability and waiting charges in the rider app.",
    };
    const segments: TimelineSegment[] = [];
    if (ride.waitMinutes > 0) {
      segments.push({ kind: "wait", label: "Pickup wait", minutes: ride.waitMinutes, detail: `${ride.waitMinutes} min driver arrival` });
    }
    segments.push({ kind: "ride", label: ride.label, minutes: ride.rideMinutes, detail: `${ride.rideMinutes} min road ride` });

    const option: JourneyOption = {
      id: `delhi-${ride.mode}`,
      mode: ride.mode,
      label: ride.label,
      fare: ride.farePaise / 100,
      knownFareMinor: ride.farePaise,
      unpricedLegCount: 0,
      priceSummary: formatFare(ride.farePaise / 100),
      pickup: departure,
      arrival: end,
      waitMinutes: ride.waitMinutes,
      rideMinutes: ride.rideMinutes,
      totalMinutes: ride.waitMinutes + ride.rideMinutes,
      transfers: 0,
      eligible: issues.length === 0,
      reasons: issues.map(issue => issue.reason),
      capacity: ride.capacity,
      bagCapacity: ride.bagCapacity,
      leg,
      legs: [leg],
      segments,
    };
    return { option, issues };
  });
}

function buildNoidaJaipurEntries(
  trip: TripInput,
  retrieved: Date,
  start: number,
  limit: number | null,
  live?: LiveEnrichment
) {
  const firstMileMode: FirstMileMode = trip.firstMileMode ?? "cab";
  const unpricedLastMile = trip.lastMileQuote === "unknown";
  const entries: { option: JourneyOption; issues: Issue[] }[] = [];

  // 1) Multi-leg Rail via NDLS
  {
    const fm = NOIDA_FIRST_MILE_OPTIONS.ndls[firstMileMode];
    const railSpec = JAIPUR_CORRIDOR.rail;
    const fmPickup = start + fm.waitMinutes * minute;
    const fmArrival = fmPickup + fm.rideMinutes * minute;
    const minCutoffGap = railSpec.minBoardingBufferMinutes * minute;

    const scheduledInstant = railSpec.scheduledDepartures
      .map(t => localInstant(trip.date, t))
      .find(dep => dep >= fmArrival + minCutoffGap);

    const railDep = scheduledInstant ?? localInstant(trip.date, railSpec.scheduledDepartures[railSpec.scheduledDepartures.length - 1]);
    const actualBufferMinutes = Math.round((railDep - fmArrival) / minute);
    const infeasibleReason = scheduledInstant
      ? null
      : `Arrives NDLS at ${formatTime(toIstIso(fmArrival))} IST — misses the ${railSpec.minBoardingBufferMinutes} min boarding cutoff for the last ${railSpec.scheduledDepartures[1]} rail departure.`;

    const railArr = railDep + railSpec.railMinutes * minute;
    const lmPickup = railArr + railSpec.lastMileWaitMinutes * minute;
    const lmArrival = lmPickup + railSpec.lastMileRideMinutes * minute;

    const railTotalMinor = railSpec.farePerPassengerPaise * trip.passengers + railSpec.mandatoryFeeFlatPaise;
    const lmAmountMinor = unpricedLastMile ? null : railSpec.lastMileFarePaise;
    const knownFareMinor = fm.farePaise + railTotalMinor + (lmAmountMinor ?? 0);
    const unpricedLegCount = lmAmountMinor === null ? 1 : 0;
    const { fare, priceSummary } = summarizePrice(knownFareMinor, unpricedLegCount);

    const cap = Math.min(fm.capacity, railSpec.capacity);
    const bagCap = Math.min(fm.bagCapacity, railSpec.bagCapacity);

    const issues = checkConstraints({
      capacity: cap,
      bagCapacity: bagCap,
      pickup: fmPickup,
      arrival: lmArrival,
      limit,
      knownFareMinor,
      unpricedLegCount,
      trip,
      infeasibleReason,
    });

    const legs: JourneyLeg[] = [
      {
        environment: "demo",
        priceType: "sample",
        provider: localDemoProvider.name,
        source: "local-demo-provider",
        mode: firstMileMode,
        origin: JAIPUR_ORIGIN,
        destination: railSpec.stationOrigin,
        departure: toIstIso(fmPickup),
        arrival: toIstIso(fmArrival),
        zone: ZONE,
        capacity: fm.capacity,
        bagCapacity: fm.bagCapacity,
        baggageAssumption: "First-mile vehicle shared by your party.",
        basis: "vehicle",
        amountMinor: fm.farePaise,
        currency: "INR",
        mandatoryFeesMinor: 0,
        retrievedAt: retrieved.toISOString(),
        expiresAt: null,
        bookingCapability: "none",
        termsSummary: "Sample local NCR first-mile vehicle rate.",
      },
      {
        environment: "demo",
        priceType: "sample",
        provider: railSpec.provider,
        source: "local-demo-rail",
        mode: "rail",
        origin: railSpec.stationOrigin,
        destination: railSpec.stationDestination,
        departure: toIstIso(railDep),
        arrival: toIstIso(railArr),
        zone: ZONE,
        capacity: railSpec.capacity,
        bagCapacity: railSpec.bagCapacity,
        baggageAssumption: "Up to 1 cabin + 1 suitcase per rail berth/seat.",
        basis: "per_passenger",
        amountMinor: railSpec.farePerPassengerPaise * trip.passengers,
        currency: "INR",
        mandatoryFeesMinor: railSpec.mandatoryFeeFlatPaise,
        retrievedAt: retrieved.toISOString(),
        expiresAt: null,
        bookingCapability: "handoff",
        termsSummary: "Demo AC Chair Car fare (per passenger) + ₹41.30 portal fee. Requires approved IRCTC partner API for live ticketing.",
      },
      {
        environment: "demo",
        priceType: lmAmountMinor === null ? "unknown" : "sample",
        provider: lmAmountMinor === null ? "Jaipur station stand (unquoted)" : localDemoProvider.name,
        source: lmAmountMinor === null ? "unquoted-last-mile" : "local-demo-provider",
        mode: "auto",
        origin: railSpec.stationDestination,
        destination: JAIPUR_DESTINATION,
        departure: toIstIso(lmPickup),
        arrival: toIstIso(lmArrival),
        zone: ZONE,
        capacity: 3,
        bagCapacity: 2,
        baggageAssumption: "Jaipur station stand auto to C-Scheme.",
        basis: "vehicle",
        amountMinor: lmAmountMinor,
        currency: "INR",
        mandatoryFeesMinor: 0,
        retrievedAt: retrieved.toISOString(),
        expiresAt: null,
        bookingCapability: "none",
        termsSummary:
          lmAmountMinor === null
            ? "Night/station meter fare unknown ahead of arrival; confirm rate before boarding."
            : "Sample Jaipur last-mile auto fare per vehicle.",
      },
    ];

    const bufferMins = Math.max(0, actualBufferMinutes);
    const segments: TimelineSegment[] = [
      { kind: "wait", label: "Pickup wait", minutes: fm.waitMinutes, detail: `${fm.waitMinutes}m ${firstMileMode} arrival` },
      { kind: "ride", label: `${fm.label} to NDLS`, minutes: fm.rideMinutes, detail: JAIPUR_ORIGIN + " → NDLS" },
      { kind: "transfer", label: "Station gate & boarding buffer", minutes: bufferMins, detail: `Min ${railSpec.minBoardingBufferMinutes}m required` },
      { kind: "rail", label: "NDLS → Jaipur train", minutes: railSpec.railMinutes, detail: "AC Chair Car scheduled service" },
      { kind: "transfer", label: "Jaipur station exit", minutes: railSpec.lastMileWaitMinutes, detail: "Platform exit & stand wait" },
      { kind: "ride", label: "Last-mile to C-Scheme", minutes: railSpec.lastMileRideMinutes, detail: "JP → " + JAIPUR_DESTINATION },
    ];

    entries.push({
      option: {
        id: `noida-jaipur-rail-${firstMileMode}`,
        mode: "rail",
        label: `Train via NDLS (${firstMileMode} first-mile)`,
        fare,
        knownFareMinor,
        unpricedLegCount,
        priceSummary,
        pickup: toIstIso(fmPickup),
        arrival: toIstIso(lmArrival),
        waitMinutes: fm.waitMinutes + bufferMins + railSpec.lastMileWaitMinutes,
        rideMinutes: fm.rideMinutes + railSpec.railMinutes + railSpec.lastMileRideMinutes,
        totalMinutes: Math.round((lmArrival - fmPickup) / minute),
        transfers: 2,
        eligible: issues.length === 0,
        reasons: issues.map(i => i.reason),
        capacity: cap,
        bagCapacity: bagCap,
        leg: legs[1],
        legs,
        segments,
      },
      issues,
    });
  }

  // 2) Multi-leg Flight DEL -> JAI (with optional Duffel sandbox offer enrichment)
  {
    const fm = NOIDA_FIRST_MILE_OPTIONS.delAirport[firstMileMode];
    const flSpec = JAIPUR_CORRIDOR.flight;
    const fmPickup = start + fm.waitMinutes * minute;
    const fmArrival = fmPickup + fm.rideMinutes * minute;
    const securityMs = flSpec.airportSecurityMinutes * minute;

    const liveOffer = live?.duffelFlightOffer ?? null;
    const matchedDeparture =
      liveOffer && Date.parse(liveOffer.departureIso) >= fmArrival + securityMs
        ? Date.parse(liveOffer.departureIso)
        : flSpec.scheduledDepartures.map(t => localInstant(trip.date, t)).find(dep => dep >= fmArrival + securityMs);

    const flDep = matchedDeparture ?? localInstant(trip.date, flSpec.scheduledDepartures[flSpec.scheduledDepartures.length - 1]);
    const securityWaitMins = Math.max(0, Math.round((flDep - fmArrival) / minute));
    const infeasibleReason = matchedDeparture
      ? null
      : `Arrives DEL at ${formatTime(toIstIso(fmArrival))} IST — misses the ${flSpec.airportSecurityMinutes} min security cutoff for the last ${flSpec.scheduledDepartures[1]} DEL → JAI flight.`;

    const airMinutes = liveOffer ? liveOffer.durationMinutes : flSpec.flightMinutes;
    const flArr = flDep + airMinutes * minute;
    const lmPickup = flArr + flSpec.arrivalTransferMinutes * minute;
    const lmArrival = lmPickup + flSpec.lastMileRideMinutes * minute;

    const baseFlightPaise = liveOffer
      ? liveOffer.baseFarePerPassengerPaise * trip.passengers
      : flSpec.farePerPassengerPaise * trip.passengers;
    const feesFlightPaise = liveOffer
      ? liveOffer.taxesPerPassengerPaise * trip.passengers
      : flSpec.mandatoryFeePerPassengerPaise * trip.passengers;

    const lmAmountMinor = unpricedLastMile ? null : flSpec.lastMileFarePaise;
    const knownFareMinor = fm.farePaise + baseFlightPaise + feesFlightPaise + (lmAmountMinor ?? 0);
    const unpricedLegCount = lmAmountMinor === null ? 1 : 0;
    const { fare, priceSummary } = summarizePrice(knownFareMinor, unpricedLegCount);

    const cap = Math.min(fm.capacity, flSpec.capacity);
    const bagCap = Math.min(fm.bagCapacity, flSpec.bagCapacity);

    const issues = checkConstraints({
      capacity: cap,
      bagCapacity: bagCap,
      pickup: fmPickup,
      arrival: lmArrival,
      limit,
      knownFareMinor,
      unpricedLegCount,
      trip,
      infeasibleReason,
    });

    const legs: JourneyLeg[] = [
      {
        environment: "demo",
        priceType: "sample",
        provider: localDemoProvider.name,
        source: "local-demo-provider",
        mode: firstMileMode,
        origin: JAIPUR_ORIGIN,
        destination: flSpec.airportOrigin,
        departure: toIstIso(fmPickup),
        arrival: toIstIso(fmArrival),
        zone: ZONE,
        capacity: fm.capacity,
        bagCapacity: fm.bagCapacity,
        baggageAssumption: "First-mile ride to DEL airport.",
        basis: "vehicle",
        amountMinor: fm.farePaise,
        currency: "INR",
        mandatoryFeesMinor: 0,
        retrievedAt: retrieved.toISOString(),
        expiresAt: null,
        bookingCapability: "none",
      },
      {
        environment: liveOffer ? "sandbox" : "demo",
        priceType: liveOffer ? "exact" : "sample",
        provider: liveOffer ? liveOffer.provider : flSpec.provider,
        source: liveOffer ? "duffel-sandbox" : "clarion-simulated-air",
        mode: "flight",
        origin: flSpec.airportOrigin,
        destination: flSpec.airportDestination,
        departure: toIstIso(flDep),
        arrival: toIstIso(flArr),
        zone: ZONE,
        capacity: flSpec.capacity,
        bagCapacity: flSpec.bagCapacity,
        baggageAssumption: "15 kg check-in + 7 kg cabin bag per passenger.",
        basis: "per_passenger",
        amountMinor: baseFlightPaise,
        currency: "INR",
        mandatoryFeesMinor: feesFlightPaise,
        retrievedAt: liveOffer ? liveOffer.retrievedAt : retrieved.toISOString(),
        expiresAt: liveOffer ? liveOffer.expiresAt : new Date(retrieved.getTime() + 15 * minute).toISOString(),
        bookingCapability: "sandbox",
        termsSummary: liveOffer
          ? liveOffer.termsSummary
          : "Sandbox / demo flight quote per passenger + mandatory airport fees. Simulated test booking creates a reference without live payment.",
        offerId: liveOffer?.offerId ?? `demo_off_del_jai_${trip.passengers}pax`,
      },
      {
        environment: "demo",
        priceType: lmAmountMinor === null ? "unknown" : "sample",
        provider: lmAmountMinor === null ? "JAI airport stand (unquoted)" : localDemoProvider.name,
        source: lmAmountMinor === null ? "unquoted-last-mile" : "local-demo-provider",
        mode: "cab",
        origin: flSpec.airportDestination,
        destination: JAIPUR_DESTINATION,
        departure: toIstIso(lmPickup),
        arrival: toIstIso(lmArrival),
        zone: ZONE,
        capacity: 4,
        bagCapacity: 3,
        baggageAssumption: "Jaipur airport cab into C-Scheme.",
        basis: "vehicle",
        amountMinor: lmAmountMinor,
        currency: "INR",
        mandatoryFeesMinor: 0,
        retrievedAt: retrieved.toISOString(),
        expiresAt: null,
        bookingCapability: "none",
        termsSummary:
          lmAmountMinor === null ? "Unquoted airport curb fare; confirm before riding." : "Sample Jaipur airport-to-city cab fare.",
      },
    ];

    const segments: TimelineSegment[] = [
      { kind: "wait", label: "Pickup wait", minutes: fm.waitMinutes, detail: `${fm.waitMinutes}m ${firstMileMode} arrival` },
      { kind: "ride", label: `${fm.label} to DEL`, minutes: fm.rideMinutes, detail: JAIPUR_ORIGIN + " → IGI Airport" },
      { kind: "transfer", label: "Bag-drop & security buffer", minutes: securityWaitMins, detail: `Min ${flSpec.airportSecurityMinutes}m required at DEL` },
      { kind: "flight", label: "DEL → JAI flight", minutes: airMinutes, detail: `${airMinutes} min airborne` },
      { kind: "transfer", label: "Luggage & JAI exit", minutes: flSpec.arrivalTransferMinutes, detail: "Terminal claim walk" },
      { kind: "ride", label: "JAI → C-Scheme cab", minutes: flSpec.lastMileRideMinutes, detail: JAIPUR_DESTINATION },
    ];

    entries.push({
      option: {
        id: `noida-jaipur-flight-${firstMileMode}`,
        mode: "flight",
        label: `Flight DEL → JAI (${firstMileMode} first-mile)`,
        fare,
        knownFareMinor,
        unpricedLegCount,
        priceSummary,
        pickup: toIstIso(fmPickup),
        arrival: toIstIso(lmArrival),
        waitMinutes: fm.waitMinutes + securityWaitMins + flSpec.arrivalTransferMinutes,
        rideMinutes: fm.rideMinutes + airMinutes + flSpec.lastMileRideMinutes,
        totalMinutes: Math.round((lmArrival - fmPickup) / minute),
        transfers: 2,
        eligible: issues.length === 0,
        reasons: issues.map(i => i.reason),
        capacity: cap,
        bagCapacity: bagCap,
        leg: legs[1],
        legs,
        segments,
      },
      issues,
    });
  }

  // 3) Direct Intercity Cab via NH-48 (optionally enriched by Google Routes duration estimate)
  {
    const cabSpec = JAIPUR_CORRIDOR.directCab;
    const driveMins = live?.googleDriveEstimate?.durationMinutes ?? cabSpec.rideMinutes;
    const env = live?.googleDriveEstimate ? "estimated" : "demo";
    const pickup = start + cabSpec.waitMinutes * minute;
    const arrival = pickup + driveMins * minute;
    const knownFareMinor = cabSpec.fareVehiclePaise + cabSpec.tollFlatPaise;
    const { fare, priceSummary } = summarizePrice(knownFareMinor, 0);

    const issues = checkConstraints({
      capacity: cabSpec.capacity,
      bagCapacity: cabSpec.bagCapacity,
      pickup,
      arrival,
      limit,
      knownFareMinor,
      unpricedLegCount: 0,
      trip,
    });

    const leg: JourneyLeg = {
      environment: env,
      priceType: env === "estimated" ? "estimated" : "sample",
      provider: cabSpec.provider,
      source: live?.googleDriveEstimate ? live.googleDriveEstimate.source : "local-demo-provider",
      mode: "cab",
      origin: JAIPUR_ORIGIN,
      destination: JAIPUR_DESTINATION,
      departure: toIstIso(pickup),
      arrival: toIstIso(arrival),
      zone: ZONE,
      capacity: cabSpec.capacity,
      bagCapacity: cabSpec.bagCapacity,
      baggageAssumption: "Boot fits up to 3 suitcases shared across the car.",
      basis: "vehicle",
      amountMinor: cabSpec.fareVehiclePaise,
      currency: "INR",
      mandatoryFeesMinor: cabSpec.tollFlatPaise,
      retrievedAt: live?.googleDriveEstimate ? live.googleDriveEstimate.retrievedAt : retrieved.toISOString(),
      expiresAt: null,
      bookingCapability: "none",
      termsSummary: "Includes NH-48 fastag/state tolls (₹320) once for the whole car.",
    };

    const segments: TimelineSegment[] = [
      { kind: "wait", label: "Sedan arrival", minutes: cabSpec.waitMinutes, detail: `${cabSpec.waitMinutes}m wait at Noida Sector 62` },
      {
        kind: "ride",
        label: "Direct NH-48 expressway cab",
        minutes: driveMins,
        detail: live?.googleDriveEstimate
          ? `Google Routes live drive estimate (${Math.round(live.googleDriveEstimate.distanceMeters / 1000)} km)`
          : "Door-to-door without transfers",
      },
    ];

    entries.push({
      option: {
        id: "noida-jaipur-cab-direct",
        mode: "cab",
        label: "Direct Intercity Cab",
        fare,
        knownFareMinor,
        unpricedLegCount: 0,
        priceSummary,
        pickup: toIstIso(pickup),
        arrival: toIstIso(arrival),
        waitMinutes: cabSpec.waitMinutes,
        rideMinutes: driveMins,
        totalMinutes: cabSpec.waitMinutes + driveMins,
        transfers: 0,
        eligible: issues.length === 0,
        reasons: issues.map(i => i.reason),
        capacity: cabSpec.capacity,
        bagCapacity: cabSpec.bagCapacity,
        leg,
        legs: [leg],
        segments,
      },
      issues,
    });
  }

  return entries;
}

export function searchJourneys(
  input: TripInput,
  retrieved = new Date(),
  rides = localDemoProvider.search(),
  live?: LiveEnrichment
): JourneyResult {
  const trip = { ...input };
  const routeCheck = detectCorridor(trip);
  const empty: JourneyResult = {
    corridor: routeCheck.corridor,
    trip,
    coverage: routeCheck.coverage,
    options: [],
    recommended: null,
    cheapest: null,
    fastest: null,
    explanation: routeCheck.explanation,
    suggestion: null,
  };
  if (routeCheck.coverage !== "supported") return empty;

  const start = localInstant(trip.date, trip.startTime);
  const limit = trip.timeLimit ? localInstant(trip.date, trip.timeLimit) + (trip.limitDayOffset ?? 0) * 24 * 60 * minute : null;

  const entries =
    routeCheck.corridor === "noida-jaipur"
      ? buildNoidaJaipurEntries(trip, retrieved, start, limit, live)
      : buildDelhiLocalEntries(trip, retrieved, rides, start, limit);

  const options = entries.map(entry => entry.option);
  const eligible = options.filter(option => option.eligible);
  if (!eligible.length) {
    return {
      ...empty,
      options,
      explanation: "No seeded option meets all your settings.",
      suggestion: suggestChange(entries, trip),
    };
  }

  // Only fully priced options can win `cheapest` or participate in savings claims.
  const fullyPricedEligible = eligible.filter(option => option.unpricedLegCount === 0);
  const byCost = (a: JourneyOption, b: JourneyOption) => a.knownFareMinor - b.knownFareMinor || a.totalMinutes - b.totalMinutes;
  const byDuration = (a: JourneyOption, b: JourneyOption) => a.totalMinutes - b.totalMinutes || a.unpricedLegCount - b.unpricedLegCount || byCost(a, b);

  const byFare = [...fullyPricedEligible].sort(byCost);
  const byTime = [...eligible].sort(byDuration);
  const fastest = byTime[0];
  const cheapest = byFare[0] ?? null;

  // For Best fit, compare balanced cost vs time within a route-appropriate window (5m local Delhi, 20m intercity).
  const timeSlack = routeCheck.corridor === "noida-jaipur" ? 20 : 5;
  const closeInTime = (option: JourneyOption) => option.totalMinutes <= fastest.totalMinutes + timeSlack;
  const balancedPool = fullyPricedEligible.length > 0 ? fullyPricedEligible : eligible;
  const balanced = [...balancedPool].filter(closeInTime).sort(byCost);
  const balancedFull = balanced.length > 0 ? [...balanced, ...byTime.filter(o => !balanced.some(b => b.id === o.id))] : byTime;

  const ranked =
    trip.priority === "cheapest"
      ? [...byFare, ...eligible.filter(o => o.unpricedLegCount > 0)]
      : trip.priority === "fastest"
      ? byTime
      : balancedFull;

  const choice = ranked[0];
  const alternative =
    choice.mode === fastest.mode
      ? byFare.find(option => option.mode !== choice.mode) ?? eligible.find(option => option.mode !== choice.mode)
      : fastest;

  const hasLiveOrEstimated = options.some(o => o.legs.some(l => l.environment === "sandbox" || l.environment === "estimated"));

  return {
    ...empty,
    dataNotice: hasLiveOrEstimated
      ? "Combined view: Google Routes / Duffel sandbox estimates paired with demo fares."
      : "Demo data only — sample schedules and fares for local comparison.",
    options: [...ranked, ...options.filter(option => !option.eligible)],
    recommended: choice.mode,
    cheapest: cheapest?.mode ?? null,
    fastest: fastest.mode,
    explanation: explainChoice(choice, alternative),
  };
}
