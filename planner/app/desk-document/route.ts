import { readTravelPage } from "../../lib/document";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  // Read on each request so an edit to the root HTML appears on refresh.
  const source = await readTravelPage();
  const document = source.replace(
    '<meta name="clarion-runtime" content="offline">',
    '<meta name="clarion-runtime" content="next">',
  );
  return new Response(document, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
