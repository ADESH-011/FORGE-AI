import { todayInIndia, type TripInput } from "./planner";

const counts: Record<string, number> = { zero: 0, no: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, ek: 1, do: 2, teen: 3, char: 4, chaar: 4, paanch: 5 };
const countToken = "(\\d+|" + Object.keys(counts).join("|") + ")";
const countValue = (match: string) => counts[match.toLowerCase()] ?? Number(match);
const timeToken = "(\\d{1,2})(?::(\\d{2}))?\\s*(am|pm)?\\b";

function asTime(hour: string, minutes = "00", meridiem?: string) {
  let n = Number(hour);
  if (meridiem) {
    if (n < 1 || n > 12) return null;
    n = n % 12 + (meridiem.toLowerCase() === "pm" ? 12 : 0);
  }
  return n < 24 && Number(minutes) < 60 ? String(n).padStart(2, "0") + ":" + minutes : null;
}

const unsupported = "Try “Two people, arrive by 09:30”, or enter the trip details below.";

/** Small, local parser for the authored trip. Every inferred detail stays editable. */
export function parseTrip(text: string, base: TripInput): { trip: TripInput; understood: boolean; message: string } {
  const input = text.trim().replace(/[’‘]/g, "'").replace(/\s+/g, " ").slice(0, 600);
  const trip = { ...base };
  let recognized = false;
  const reject = (message: string) => ({ trip: { ...base }, understood: false, message });
  if (!input) return reject(unsupported);

  const passenger = input.match(new RegExp("\\b" + countToken + "\\s+(?:of us|people|persons?|passengers?|travell?ers?|adults?|riders?|log|dost)\\b", "i"));
  if (passenger) {
    const count = countValue(passenger[1]);
    if (count < 1 || count > 12) return reject("Enter 1–12 travellers in the trip form.");
    trip.passengers = count; recognized = true;
  } else if (/\b(?:friend joins|friend is joining|friend comes|friend joins me|add (?:a|one) (?:friend|passenger)|mere saath (?:ek )?dost|mera dost bhi|dost bhi (?:aa|aayega)|my friend and i|me and my friend)\b/i.test(input)) {
    trip.passengers = /my friend and i|me and my friend/i.test(input) ? 2 : base.passengers + 1;
    if (trip.passengers > 12) return reject("The form supports up to 12 travellers.");
    recognized = true;
  } else if (/\b(?:solo|alone|just me|akele)\b/i.test(input)) {
    trip.passengers = 1; recognized = true;
  }
  const bags = input.match(new RegExp("\\b" + countToken + "\\s+(?:bags?|suitcases?|luggage|baggage)\\b", "i"));
  if (bags) {
    trip.bags = countValue(bags[1]);
    if (trip.bags > 12) return reject("Enter up to 12 bags in the trip form.");
    recognized = true;
  }
  const budget = input.match(/(?:budget(?: of| is)?|under|up to|at most|maximum|max|within)\s*(?:rs\.?|inr|₹)?\s*([\d,]+(?:\.\d+)?)/i)
    ?? input.match(/(?:₹|rs\.?|inr)\s*([\d,]+(?:\.\d+)?)\s*(?:budget|max|tak)/i);
  if (budget) {
    const value = Number(budget[1].replace(/,/g, ""));
    if (!Number.isFinite(value) || value > 1_000_000 || Math.abs(Math.round(value * 100) - value * 100) > 0.000001) return reject("Enter a valid total budget in rupees.");
    trip.budget = value; recognized = true;
  } else if (/\bno budget(?: limit)?\b/i.test(input)) {
    trip.budget = null; recognized = true;
  }
  if (/\b(?:step[- ]free|wheelchair)\b/i.test(input)) { trip.stepFree = true; recognized = true; }

  const priority = input.match(/\b(cheapest|cheap|sasta|cheaper|fastest|quickest|jaldi|best fit|balanced)\b/i)?.[1].toLowerCase();
  if (priority) {
    trip.priority = ["cheapest", "cheap", "sasta", "cheaper"].includes(priority) ? "cheapest" : ["fastest", "quickest", "jaldi"].includes(priority) ? "fastest" : "best";
    recognized = true;
  }
  const limit = input.match(new RegExp("\\b(arrive|arrival|reach|pickup|pick up|depart|leave)(?:\\s+(?:by|before|no later than))\\s+" + timeToken, "i"));
  const hindiLimit = input.match(new RegExp("\\b" + timeToken + "\\s*(?:baje\\s*)?tak\\s*(?:pahunchna|pahuchna|pahunch|pahuch)", "i"));
  if (limit || hindiLimit) {
    const t = limit ? asTime(limit[2], limit[3], limit[4]) : asTime(hindiLimit![1], hindiLimit![2], hindiLimit![3]);
    if (!t) return reject("Enter a valid pickup or arrival deadline.");
    trip.timeLimit = t;
    trip.timeMode = limit && /pickup|pick up|depart|leave/i.test(limit[1]) ? "depart-by" : "arrive-by";
    trip.limitDayOffset = /\bnext[- ]day\b/i.test(input) ? 1 : 0;
    recognized = true;
  } else if (/\b(?:no deadline|remove (?:the )?deadline)\b/i.test(input)) {
    trip.timeLimit = null; trip.limitDayOffset = 0; recognized = true;
  }
  const start = input.match(new RegExp("\\b(?:start|leave|depart|ready)(?:\\s+at|\\s+from)?\\s+" + timeToken, "i"));
  if (start) {
    const t = asTime(start[1], start[2], start[3]);
    if (!t) return reject("Enter a valid start time.");
    trip.startTime = t; recognized = true;
  }
  const explicitDate = input.match(/\b\d{4}-\d{2}-\d{2}\b/)?.[0];
  if (explicitDate) {
    const d = new Date(explicitDate + "T12:00:00Z");
    if (!Number.isFinite(d.getTime()) || d.toISOString().slice(0, 10) !== explicitDate) return reject("Enter a valid calendar date.");
    trip.date = explicitDate; recognized = true;
  } else if (/\b(tomorrow|kal)\b/i.test(input)) {
    trip.date = todayInIndia(new Date(Date.now() + 86_400_000)); recognized = true;
  } else if (/\b(today|aaj)\b/i.test(input)) {
    trip.date = todayInIndia(); recognized = true;
  }

  // Use the user's endpoints even when they are outside the sample. The engine
  // then explains coverage rather than returning an unrelated Delhi itinerary.
  const trimPlace = (value: string) => value
    .split(/(?:[,;]?\s+|[,;])(?=(?:arriv(?:e|ing)|depart|leav(?:e|ing)|start|pick ?up|by \d|tomorrow|today|budget|under|on \d{4}|for (?:\d+|one|two|three)|with (?:\d+|one|two|no)|at \d|\d+ (?:people|bags)|jaana|jana)\b)/i)[0]
    .replace(/[.!?]+$/, "").trim();
  const hindi = input.match(/^(.+?)\s+se\s+(.+?)(?:\s+tak\b|\s+jaana\b|\s+jana\b|$)/i);
  const english = input.match(/(?:^|\bfrom\s+)(.+?)\s+(?:to|→)\s+(.+)/i);
  const route = hindi ?? english;
  if (route) {
    const rawFrom = route[1].replace(/^.*?\bfrom\s+/i, "").replace(/^(?:take me|travel|ride|trip|go|plan a ride|mujhe)\s+/i, "");
    const from = trimPlace(rawFrom.replace(/^(?:(?:aaj|kal|mujhe|\d+ log|do log|ek bag)[,;]?\s+)+/i, ""));
    const to = trimPlace(route[2]);
    // 'Up to 200' describes a budget, not a route.
    if (from && to && !/\bup$/i.test(from)) { trip.from = from; trip.to = to; recognized = true; }
  } else {
    // A partial edit must preserve the other endpoint, e.g. "two people from Mumbai".
    const fromOnly = input.match(/\bfrom\s+(?!\d{1,2}(?::|\s*(?:am|pm)\b))(.+)/i);
    const toOnly = input.match(/^(?:to|take me to|drop me (?:at|near)|destination(?: is)?)\s+(.+)/i);
    if (fromOnly) { trip.from = trimPlace(fromOnly[1]); recognized = true; }
    if (toOnly) { trip.to = trimPlace(toOnly[1]); recognized = true; }
  }
  if (!recognized) return reject(unsupported);
  return { trip, understood: true, message: "Trip details updated. You can edit any field." };
}
