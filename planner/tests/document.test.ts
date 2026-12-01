import assert from "node:assert/strict";
import test from "node:test";
import { parseSampleRides, readTravelPage } from "../lib/document";
import { defaultTrip, searchJourneys } from "../lib/planner";

test("the HTML fare table supplies the server comparison", async () => {
  const page = await readTravelPage();
  const fixture = parseSampleRides(page);
  const edited = fixture.map(ride => ride.mode === "cab" ? { ...ride, farePaise: 27500 } : ride);
  const table = '<script id="clarion-demo-rides" type="application/json">' + JSON.stringify(edited) + '</script>';
  const trip = { ...defaultTrip("2026-12-01"), passengers: 2, timeMode: "arrive-by" as const, timeLimit: "09:30" };
  const result = searchJourneys(trip, new Date(), parseSampleRides(table));
  assert.equal(result.recommended, "cab");
  assert.equal(result.options[0].fare, 275);
});

test("missing, invalid and duplicate HTML ride entries are rejected", async () => {
  const [ride] = parseSampleRides(await readTravelPage());
  const table = (data: unknown) => '<script type="application/json" id="clarion-demo-rides">' + JSON.stringify(data) + '</script>';
  assert.throws(() => parseSampleRides("<html></html>"));
  assert.throws(() => parseSampleRides(table([{ ...ride, farePaise: -1 }])));
  assert.throws(() => parseSampleRides(table([ride, ride])));
});
