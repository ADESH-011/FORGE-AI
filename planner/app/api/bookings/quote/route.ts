import { createOrRefreshQuote } from "../../../../lib/booking-store";
import { bookingQuoteSchema } from "../../../../lib/schema";

export const runtime = "nodejs";
const maxBody = 8192;

export async function POST(request: Request): Promise<Response> {
  const headers = { "Cache-Control": "no-store" };
  const json = (payload: unknown, status = 200) => Response.json(payload, { status, headers });

  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    return json({ error: "Send a JSON quote request." }, 415);
  }
  if (Number(request.headers.get("content-length")) > maxBody) {
    return json({ error: "Quote request is too large." }, 413);
  }

  try {
    const raw = await request.text();
    if (Buffer.byteLength(raw, "utf8") > maxBody) {
      return json({ error: "Quote request is too large." }, 413);
    }
    const parsed = bookingQuoteSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) {
      return json({ error: parsed.error.issues[0]?.message ?? "Invalid quote parameters." }, 422);
    }

    const outcome = await createOrRefreshQuote(parsed.data);
    if (!outcome.ok) {
      return json({ code: outcome.code, error: outcome.message }, outcome.status);
    }
    return json({ quote: outcome.quote }, 200);
  } catch {
    return json({ error: "Could not read the quote request." }, 400);
  }
}
