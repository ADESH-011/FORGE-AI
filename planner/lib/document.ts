import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import type { DemoRide } from "./providers/local-demo";

const documentPath = path.resolve(process.cwd(), "..", "index.html");
const ride = z.object({
  mode: z.enum(["bike", "auto", "cab"]),
  label: z.string().trim().min(1),
  farePaise: z.number().int().nonnegative(),
  waitMinutes: z.number().int().nonnegative(),
  rideMinutes: z.number().int().positive(),
  capacity: z.number().int().positive(),
  bagCapacity: z.number().int().nonnegative(),
});
const rides = z.array(ride).min(1).max(3).refine(
  entries => new Set(entries.map(entry => entry.mode)).size === entries.length,
  "Each ride mode must appear once.",
);

export function parseSampleRides(document: string): DemoRide[] {
  const block = document.match(/<script\b(?=[^>]*\bid\s*=\s*["']clarion-demo-rides["'])[^>]*>([\s\S]*?)<\/script\s*>/i);
  if (!block) throw new Error("Missing Delhi ride data in index.html.");
  return rides.parse(JSON.parse(block[1]));
}

let cached: { version: string; page: string } | undefined;
export async function readTravelPage(): Promise<string> {
  const file = await stat(documentPath, { bigint: true });
  const version = file.ino + ":" + file.mtimeNs + ":" + file.size;
  if (cached?.version === version) return cached.page;
  const page = await readFile(documentPath, "utf8");
  cached = { version, page };
  return page;
}
