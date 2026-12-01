import { randomUUID } from "node:crypto";
import { searchDuffelSandboxOffers } from "../../../lib/providers/duffel-sandbox";
import { fetchGoogleRouteEstimate } from "../../../lib/providers/google-routes";
import { JAIPUR_DESTINATION, JAIPUR_ORIGIN, localDemoProvider } from "../../../lib/providers/local-demo";
import { searchJourneys } from "../../../lib/planner";
import { searchSchema } from "../../../lib/schema";

export const runtime = "nodejs";
const maxBody = 8192;
const windowMs = 60_000;
const requestsPerMinute = 180;
const sessionRequestsPerMinute = 45;
const sessions = new Map<string, number>();
let windowStart = Date.now();
let requests = 0;

/** Ephemeral, process-local limits suit the account-free local demo. */
export async function POST(request: Request): Promise<Response> {
  const now = Date.now();
  if (now - windowStart >= windowMs) {
    requests = 0;
    sessions.clear();
    windowStart = now;
  }
  const headers: Record<string, string> = { "Cache-Control": "no-store" };
  const response = (payload: unknown, status = 200) => Response.json(payload, { status, headers });
  const limited = () => {
    headers["Retry-After"] = String(Math.max(1, Math.ceil((windowStart + windowMs - now) / 1000)));
    return response({ error: "Too many searches. Try again in a minute." }, 429);
  };
  if (++requests > requestsPerMinute) return limited();
  const supplied = request.headers.get("cookie")?.match(/(?:^|;\s*)clarion_search=([a-f0-9-]{36})(?:;|$)/i)?.[1];
  let sessionId = supplied;
  if (!sessionId || !sessions.has(sessionId)) {
    sessionId = randomUUID();
    const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
    headers["Set-Cookie"] = "clarion_search=" + sessionId + "; HttpOnly; SameSite=Strict; Path=/api/journeys; Max-Age=60" + secure;
  }
  const count = (sessions.get(sessionId) ?? 0) + 1;
  sessions.set(sessionId, count);
  if (count > sessionRequestsPerMinute) return limited();
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) return response({ error: "Send a JSON trip request." }, 415);
  if (Number(request.headers.get("content-length")) > maxBody) return response({ error: "Trip request is too large." }, 413);
  const reader = request.body?.getReader();
  if (!reader) return response({ error: "A trip request is required." }, 400);
  const decoder = new TextDecoder();
  let length = 0;
  let body = "";
  try {
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      length += part.value.byteLength;
      if (length > maxBody) {
        await reader.cancel();
        return response({ error: "Trip request is too large." }, 413);
      }
      body += decoder.decode(part.value, { stream: true });
    }
    const parsed = searchSchema.safeParse(JSON.parse(body + decoder.decode()));
    if (!parsed.success) return response({ error: parsed.error.issues[0]?.message ?? "Check the trip fields." }, 422);

    const trip = parsed.data.trip;
    let googleDriveEstimate = null;
    let duffelFlightOffer = null;

    if (trip.from.toLowerCase().includes("noida") && trip.to.toLowerCase().includes("jaipur")) {
      const [routeRes, airRes] = await Promise.allSettled([
        fetchGoogleRouteEstimate(JAIPUR_ORIGIN, JAIPUR_DESTINATION),
        searchDuffelSandboxOffers({
          originAirport: "DEL",
          destinationAirport: "JAI",
          departureDate: trip.date,
          passengers: trip.passengers,
        }),
      ]);
      if (routeRes.status === "fulfilled" && routeRes.value.ok) {
        googleDriveEstimate = routeRes.value;
      }
      if (airRes.status === "fulfilled" && airRes.value) {
        duffelFlightOffer = airRes.value;
      }
    }

    return response(searchJourneys(trip, new Date(), localDemoProvider.search(), { googleDriveEstimate, duffelFlightOffer }));
  } catch {
    return response({ error: "Could not read the trip request." }, 400);
  } finally {
    reader.releaseLock();
  }
}
