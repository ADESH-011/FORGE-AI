export interface RouteEstimate {
  ok: true;
  durationMinutes: number;
  distanceMeters: number;
  polyline: string | null;
  environment: "estimated";
  source: string;
  retrievedAt: string;
}

export type RouteEstimateFailure = {
  ok: false;
  reason: "missing_key" | "api_error" | "timeout" | "empty_route";
};

/**
 * Calls Google Routes API v2 (`directions/v2:computeRoutes`) with the mandatory
 * `X-Goog-FieldMask` header and a strict server timeout.
 * Never throws or logs API keys; falls back cleanly when unconfigured.
 */
export async function fetchGoogleRouteEstimate(
  originAddress: string,
  destinationAddress: string
): Promise<RouteEstimate | RouteEstimateFailure> {
  const apiKey = process.env.GOOGLE_ROUTES_API_KEY?.trim();
  if (!apiKey) {
    return { ok: false, reason: "missing_key" };
  }

  const endpoint = "https://routes.googleapis.com/directions/v2:computeRoutes";
  const body = {
    origin: { address: originAddress },
    destination: { address: destinationAddress },
    travelMode: "DRIVE",
    routingPreference: "TRAFFIC_AWARE",
    computeAlternativeRoutes: false,
    units: "METRIC",
  };

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask": "routes.duration,routes.distanceMeters,routes.polyline.encodedPolyline",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(4500),
    });

    if (!res.ok) {
      return { ok: false, reason: "api_error" };
    }

    const payload = (await res.json()) as {
      routes?: Array<{
        duration?: string;
        distanceMeters?: number;
        polyline?: { encodedPolyline?: string };
      }>;
    };

    const first = payload.routes?.[0];
    if (!first?.duration) {
      return { ok: false, reason: "empty_route" };
    }

    const secondsMatch = first.duration.match(/^(\d+(?:\.\d+)?)s$/);
    const seconds = secondsMatch ? Number(secondsMatch[1]) : NaN;
    if (!Number.isFinite(seconds) || seconds <= 0) {
      return { ok: false, reason: "empty_route" };
    }

    return {
      ok: true,
      durationMinutes: Math.max(1, Math.round(seconds / 60)),
      distanceMeters: first.distanceMeters ?? 0,
      polyline: first.polyline?.encodedPolyline ?? null,
      environment: "estimated",
      source: "google-routes-v2",
      retrievedAt: new Date().toISOString(),
    };
  } catch (err) {
    if (err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError")) {
      return { ok: false, reason: "timeout" };
    }
    return { ok: false, reason: "api_error" };
  }
}
