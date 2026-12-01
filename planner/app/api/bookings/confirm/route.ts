import { confirmQuoteBooking } from "../../../../lib/booking-store";
import { bookingConfirmSchema } from "../../../../lib/schema";

export const runtime = "nodejs";
const maxBody = 8192;

export async function POST(request: Request): Promise<Response> {
  const headers = { "Cache-Control": "no-store" };
  const json = (payload: unknown, status = 200) => Response.json(payload, { status, headers });

  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    return json({ error: "Send a JSON confirmation request." }, 415);
  }
  if (Number(request.headers.get("content-length")) > maxBody) {
    return json({ error: "Confirmation request is too large." }, 413);
  }

  try {
    const raw = await request.text();
    if (Buffer.byteLength(raw, "utf8") > maxBody) {
      return json({ error: "Confirmation request is too large." }, 413);
    }
    const parsed = bookingConfirmSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) {
      return json({ error: parsed.error.issues[0]?.message ?? "Check passenger name and email." }, 422);
    }

    const outcome = await confirmQuoteBooking(parsed.data);
    if (!outcome.ok) {
      return json(
        {
          code: outcome.code,
          error: outcome.message,
          quote: outcome.quote ?? null,
          booking: outcome.booking ?? null,
        },
        outcome.status
      );
    }

    return json({ deduplicated: outcome.deduplicated, booking: outcome.booking }, outcome.status);
  } catch {
    return json({ error: "Could not read the confirmation request." }, 400);
  }
}
