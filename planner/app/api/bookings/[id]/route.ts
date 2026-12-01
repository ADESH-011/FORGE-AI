import { getBookingById } from "../../../../lib/booking-store";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
): Promise<Response> {
  const { id } = await context.params;
  if (!id || !/^bk_[a-f0-9]{12}$/i.test(id)) {
    return Response.json({ error: "Valid booking ID is required." }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }
  const booking = await getBookingById(id);
  if (!booking) {
    return Response.json({ error: "Booking reference not found." }, { status: 404, headers: { "Cache-Control": "no-store" } });
  }
  return Response.json({ booking }, { status: 200, headers: { "Cache-Control": "no-store" } });
}
