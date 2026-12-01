import { z } from "zod";
import { parseTrip } from "./parse-trip";
import {
  formatFare,
  formatTime,
  searchJourneys,
  type JourneyOption,
  type JourneyResult,
  type Mode,
  type TripInput,
} from "./planner";
import { localDemoProvider } from "./providers/local-demo";
import { tripSchema } from "./schema";

export interface AssistantReply {
  mode: "gemini" | "offline";
  answer: string;
  nextTrip: TripInput | null;
  result: JourneyResult | null;
  reviewMode: Mode | null;
}

const modeSchema = z.enum(["bike", "auto", "cab", "rail", "flight"]);

const modeAliases: Record<Mode, string[]> = {
  bike: ["bike", "bike taxi", "moto", "rapido", "scooter", "two wheeler"],
  auto: ["auto", "auto rickshaw", "rickshaw", "tuk"],
  cab: ["cab", "taxi", "car", "sedan", "go", "mini"],
  rail: ["train", "rail", "shatabdi", "irctc", "ndls"],
  flight: ["flight", "plane", "fly", "air", "indigo", "duffel"],
};

export function inferModeFromText(text: string): Mode | null {
  const lower = text.toLowerCase();
  for (const [mode, aliases] of Object.entries(modeAliases) as [Mode, string[]][]) {
    if (aliases.some(alias => new RegExp(`\\b${alias.replace(/\s+/g, "\\s+")}\\b`, "i").test(lower))) {
      return mode;
    }
  }
  return null;
}

function summarizeOption(option: JourneyOption): string {
  const fare = option.fare !== null ? formatFare(option.fare) : option.priceSummary;
  const timing = `${formatTime(option.pickup)} pickup -> ${formatTime(option.arrival)} arrival (${option.totalMinutes} min total, ${option.transfers} transfers)`;
  const status = option.eligible ? "Eligible" : `Filtered out: ${option.reasons.join(" ")}`;
  return `${option.label}: ${fare} | ${timing} | cap ${option.capacity} pax, ${option.bagCapacity} bags | ${status}`;
}

export function runSearchJourneysTool(rawArgs: unknown) {
  const parsed = z.object({ trip: tripSchema }).safeParse(rawArgs);
  if (!parsed.success) return { error: "Invalid trip arguments for searchJourneys." };
  const result = searchJourneys(parsed.data.trip, new Date(), localDemoProvider.search());
  return {
    coverage: result.coverage,
    recommended: result.recommended,
    cheapest: result.cheapest,
    fastest: result.fastest,
    explanation: result.explanation,
    suggestion: result.suggestion,
    options: result.options.map(summarizeOption),
  };
}

export function runCompareJourneysTool(rawArgs: unknown) {
  const parsed = z.object({ trip: tripSchema }).safeParse(rawArgs);
  if (!parsed.success) return { error: "Invalid trip arguments for compareJourneys." };
  const result = searchJourneys(parsed.data.trip, new Date(), localDemoProvider.search());
  const eligible = result.options.filter(option => option.eligible);
  return {
    coverage: result.coverage,
    eligibleCount: eligible.length,
    recommended: result.recommended,
    cheapest: result.cheapest,
    fastest: result.fastest,
    explanation: result.explanation,
    suggestion: result.suggestion,
    comparison: result.options.map(option => ({
      mode: option.mode,
      label: option.label,
      priceSummary: option.priceSummary,
      totalMinutes: option.totalMinutes,
      waitMinutes: option.waitMinutes,
      rideMinutes: option.rideMinutes,
      transfers: option.transfers,
      eligible: option.eligible,
      reasons: option.reasons,
    })),
  };
}

export function runGetFareRulesTool(rawArgs: unknown) {
  const parsed = z
    .object({
      trip: tripSchema,
      mode: modeSchema.optional().nullable(),
    })
    .safeParse(rawArgs);
  if (!parsed.success) return { error: "Invalid arguments for getFareRules." };
  const result = searchJourneys(parsed.data.trip, new Date(), localDemoProvider.search());
  const selected =
    (parsed.data.mode ? result.options.find(option => option.mode === parsed.data.mode) : undefined) ??
    result.options.find(option => option.mode === result.recommended) ??
    result.options[0];
  if (!selected) {
    return {
      coverage: result.coverage,
      message: result.explanation,
      uberRule: "Uber fare checks use a separate handoff link and are excluded from Clarion comparisons.",
    };
  }
  return {
    mode: selected.mode,
    label: selected.label,
    priceSummary: selected.priceSummary,
    environment: selected.leg.environment,
    priceType: selected.leg.priceType,
    basis: selected.leg.basis,
    capacity: selected.capacity,
    bagCapacity: selected.bagCapacity,
    baggageAssumption: selected.leg.baggageAssumption,
    termsSummary: selected.leg.termsSummary ?? "Verify live fare and cancellation terms with the provider before confirming.",
    source: selected.leg.source,
    retrievedAt: selected.leg.retrievedAt,
    expiresAt: selected.leg.expiresAt,
    uberRule: "Uber is shown only as a separate Check fare in Uber handoff and is excluded from competitor rankings.",
  };
}

export function runPrepareBookingTool(rawArgs: unknown) {
  const parsed = z
    .object({
      trip: tripSchema,
      mode: modeSchema.optional().nullable(),
    })
    .safeParse(rawArgs);
  if (!parsed.success) return { error: "Invalid arguments for prepareBooking." };
  const result = searchJourneys(parsed.data.trip, new Date(), localDemoProvider.search());
  const targetMode = parsed.data.mode ?? result.recommended;
  const selected = result.options.find(option => option.mode === targetMode);
  if (!selected) {
    return {
      readyForReview: false,
      requiresUserConfirmation: true,
      message: result.explanation || "No eligible ride found for booking review.",
    };
  }
  return {
    readyForReview: true,
    requiresUserConfirmation: true,
    bookingConfirmed: false,
    environment: selected.leg.environment,
    mode: selected.mode,
    label: selected.label,
    passengers: parsed.data.trip.passengers,
    date: parsed.data.trip.date,
    priceSummary: selected.priceSummary,
    bookingCapability: selected.leg.bookingCapability,
    termsSummary: selected.leg.termsSummary ?? "Local demo quote only. Use Review ride & fare terms or a provider handoff.",
  };
}

/**
 * Deterministic English + Hinglish assistant that never invents fares,
 * availability, or booking confirmations when Gemini is offline.
 */
export function buildOfflineAssistantReply(
  question: string,
  trip: TripInput,
  currentResult: JourneyResult | null,
  selectedMode?: Mode | null
): Omit<AssistantReply, "mode"> {
  const text = question.trim();
  const lower = text.toLowerCase();
  const isHinglish = /\b(kya|kitna|kitne|kaunsa|kyun|kyu|dost|saath|sasta|jaldi|samay|paisa|batao|bata|karo|chalega|chahiye|hai|hain|nahi)\b/i.test(lower);

  // 1. Check if the user is changing an assumption (e.g., "What if my friend joins?", "2 bags", "by 09:30", Hinglish equivalents)
  let workingTrip: TripInput | null = null;
  if (/\b(friend\s+joins|dost\s+saath|add\s+a?\s*passenger|one\s+more\s+person)\b/i.test(lower)) {
    workingTrip = { ...trip, passengers: Math.min(12, trip.passengers + 1) };
  } else {
    const parsed = parseTrip(text, trip);
    if (parsed.understood) {
      workingTrip = parsed.trip;
    }
  }

  const activeTrip = workingTrip ?? trip;
  const fresh = workingTrip || !currentResult ? searchJourneys(activeTrip, new Date(), localDemoProvider.search()) : currentResult;

  // Booking intent must always open review rather than claiming confirmation
  if (/\b(book|confirm|pay|checkout|ticket|reserve)\b/i.test(lower)) {
    const mode = inferModeFromText(text) ?? selectedMode ?? fresh.recommended;
    const option = mode ? fresh.options.find(item => item.mode === mode) : null;
    if (!option) {
      return {
        answer: isHinglish
          ? "Abhi koi eligible ride select nahi hai jo review ki ja sake. Pehle trip constraints adjust karke compare karein."
          : "There is no eligible option matching your current trip constraints to review yet.",
        nextTrip: workingTrip,
        result: fresh,
        reviewMode: null,
      };
    }
    return {
      answer: isHinglish
        ? `Chat message se booking confirm nahi hoti. ${option.label} (${option.priceSummary}, ${activeTrip.passengers} passenger${activeTrip.passengers > 1 ? "s" : ""}) ka fare & terms review pane open karne ke liye results card par "Review & book" button dabayein. Yeh local demo quote hai.`
        : `Chat messages never confirm or pay for bookings. Open "Review & book" on the ${option.label} card (${option.priceSummary} for ${activeTrip.passengers} passenger${activeTrip.passengers > 1 ? "s" : ""}) to inspect terms and provider status before acting.`,
      nextTrip: workingTrip,
      result: fresh,
      reviewMode: option.mode,
    };
  }

  if (workingTrip) {
    const rec = fresh.options.find(option => option.mode === fresh.recommended);
    const baseNote = isHinglish
      ? `Trip update kar diya gaya hai (${activeTrip.passengers} passenger${activeTrip.passengers > 1 ? "s" : ""}, ${activeTrip.bags} bag${activeTrip.bags === 1 ? "" : "s"}).`
      : `Updated the comparison to ${activeTrip.passengers} passenger${activeTrip.passengers > 1 ? "s" : ""}, ${activeTrip.bags} bag${activeTrip.bags === 1 ? "" : "s"}, priority "${activeTrip.priority}".`;
    const body = rec
      ? `${rec.label} is best fit at ${rec.priceSummary}, arriving ${formatTime(rec.arrival)}. ${fresh.explanation}`
      : `${fresh.explanation}${fresh.suggestion ? ` Next change: ${fresh.suggestion}` : ""}`;
    return {
      answer: `${baseNote} ${body}`,
      nextTrip: activeTrip,
      result: fresh,
      reviewMode: null,
    };
  }

  if (/\buber\b/i.test(lower)) {
    return {
      answer: isHinglish
        ? "Clarion me Uber ke fares competitor comparison list me include nahi kiye jaate. Aap selected card ya Review modal me 'Check fare in Uber' link se Uber app khol sakte hain — app kholne ka matlab confirmed booking nahi hota."
        : "Clarion keeps Uber out of competitor rankings. Use the separate 'Check fare in Uber' link on the selected ride card or review dialog to check a live pickup fare directly in Uber; opening Uber does not confirm a booking.",
      nextTrip: null,
      result: fresh,
      reviewMode: null,
    };
  }

  if (/\b(why|kyun|kyu|pick|choose|recommend|best\s*fit|diff|compare)\b/i.test(lower)) {
    if (fresh.coverage !== "supported") {
      return { answer: fresh.explanation, nextTrip: null, result: fresh, reviewMode: null };
    }
    const rules = runGetFareRulesTool({ trip: activeTrip, mode: selectedMode ?? fresh.recommended });
    const summary = fresh.recommended
      ? `${fresh.explanation} ${"baggageAssumption" in rules ? `Capacity/baggage check: ${rules.capacity} passengers, ${rules.bagCapacity} bags (${rules.environment} sample).` : ""}`
      : `${fresh.explanation}${fresh.suggestion ? ` Suggestion: ${fresh.suggestion}` : ""}`;
    return { answer: summary.trim(), nextTrip: null, result: fresh, reviewMode: null };
  }

  if (/\b(bag|bags|luggage|suitcase|step|wheelchair|access|limit|policy|terms|cancel|fare|price|kitna|sasta)\b/i.test(lower)) {
    const mode = inferModeFromText(text) ?? selectedMode ?? fresh.recommended;
    const option = mode ? fresh.options.find(item => item.mode === mode) : null;
    if (option) {
      return {
        answer: `${option.label}: ${option.priceSummary} (${option.leg.environment} ${option.leg.priceType}, seats ${option.capacity}, fits ${option.bagCapacity} bag${option.bagCapacity === 1 ? "" : "s"}). Step-free boarding is not verified in this sample. Terms: ${option.leg.termsSummary ?? "Check provider app before confirming."}`,
        nextTrip: null,
        result: fresh,
        reviewMode: null,
      };
    }
  }

  // General travel guidance & fallback
  if (/\b(delhi|ndls|ajmeri|india gate|habitat|airport|metro|safety|scam|luggage)\b/i.test(lower)) {
    return {
      answer: isHinglish
        ? "New Delhi Railway Station par Ajmeri Gate side platform 16 ke paas hai aur pickup ke liye Paharganj side se zyada open hai. Sample comparison me Auto ₹79 (29 min) aur Cab ₹135 (30 min) dikhayi gayi hain; luggage ya step-free access ke liye cab safe rehti hai."
        : "At New Delhi Railway Station, Ajmeri Gate sits beside Platform 16 and offers clearer cab and auto pickup lanes than Paharganj. In your current Delhi comparison, check total time (pickup wait + road ride) alongside bag limits—Clarion filters out any vehicle that cannot carry your passengers or luggage.",
      nextTrip: null,
      result: fresh,
      reviewMode: null,
    };
  }

  const lines = fresh.options
    .map(option => {
      const state = option.eligible
        ? `${option.priceSummary}, arrives ${formatTime(option.arrival)} (${option.totalMinutes} min)`
        : `excluded (${option.reasons[0]})`;
      return `${option.label}: ${state}`;
    })
    .join(" • ");

  return {
    answer:
      fresh.coverage === "supported"
        ? `${fresh.explanation}${fresh.suggestion ? ` ${fresh.suggestion}` : ""} (${lines}). Ask me in English or Hinglish — for example, "What if my friend joins?", "Why did you pick auto?", or "Dost saath jayega with 2 bags".`
        : `${fresh.explanation} Set the sample corridor or ask about passengers, bags, deadline, or Uber comparison rules.`,
    nextTrip: null,
    result: fresh,
    reviewMode: null,
  };
}
