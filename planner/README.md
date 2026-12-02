# Clarion — Door-to-Door India Travel Planner

Clarion answers one practical question cleanly: **"What is the best way for me to get from this address to that address?"**

It compares local cabs, auto-rickshaws and bike taxis alongside intercity rail, flights and highway cabs on total door-to-door time (pickup wait, transfers, boarding/security buffers and road legs) and verified known fares.

## Local Setup (Zero Accounts or Credentials Required)

```bash
cd /Users/apple/Documents/Clarion-AI/planner
npm install
cp .env.example .env
npm run typecheck
npm test
npm run build
npm run dev
```

Or from the workspace root `/Users/apple/Documents/Clarion-AI`:

```bash
npm --prefix planner run typecheck
npm --prefix planner test
npm --prefix planner run build
npm --prefix planner run dev
```

Visit `http://localhost:3000`.

## Seeded Corridors & Demo Behaviour

1. **Delhi NCR local:** `New Delhi Railway Station, Ajmeri Gate` → `India Habitat Centre, Gate 3`
   - Compares sample local **Bike taxi** (₹54), **Auto-rickshaw** (₹79), and **Cab** (₹135).
2. **Noida → Jaipur intercity (2 passengers seeded):** `Noida Sector 62` → `C-Scheme, Jaipur`
   - Compares **Train via NDLS** (₹2,491.30 total across shared first-mile + per-passenger rail + Jaipur last-mile), **Flight DEL → JAI** (₹8,210 showing the 90 min airport security buffer that turns a 55 min flight into a 4h 32m trip), and **Direct Intercity Cab** (₹4,970 shared, 0 transfers).
   - Toggle **"Simulate unpriced Jaipur last-mile meter"** to verify partial pricing (`₹X known + one unpriced leg`) excluded from cheapest/savings comparisons.

All demo quotes and sandbox confirmations are labelled clearly in the UI (`DEMO MODE` / `SANDBOX TEST MODE`). Real transactions stay disabled by default (`CLARION_ENABLE_LIVE_BOOKINGS` unset/false).

## Environment Variables & Provider Matrix

| Variable / Provider | How to obtain | What works without it | Approval / Production notes |
| :--- | :--- | :--- | :--- |
| `GOOGLE_ROUTES_API_KEY` | Google Cloud Console -> Routes API (`directions/v2:computeRoutes`) | Seeded Delhi NCR and Noida–Jaipur demo durations work offline. | Enable Routes API billing & restrict key to server IP. Live road estimates marked `estimated`. |
| `GEMINI_API_KEY` | Google AI Studio / Gemini Developer API | `"Ask Clarion"` runs deterministically offline in English & Hinglish using verified tool outputs. | Server-side REST only; never exposed to client bundles or logs. |
| `DUFFEL_TEST_ACCESS_TOKEN` | Duffel Dashboard -> Test access tokens (`duffel_test_...`) | Local DEL → JAI simulated flight sandbox flows, quote refresh, idempotent test confirmation & partial-leg recovery run locally. | Live flight ticketing requires Duffel live verification & `CLARION_ENABLE_LIVE_BOOKINGS=true`. |
| `CLARION_DB_PATH` | Optional filesystem path for persistent booking & idempotency JSON store | Defaults to `planner/.clarion-data/bookings.json`. | Ensures double-click deduplication and partial leg recovery across restarts. |
| `CLARION_ENABLE_LIVE_BOOKINGS` | Explicit opt-in flag (`true` / empty) | Disabled by default; keeps payments/real bookings locked off. | Only enable after approved merchant & partner agreements. |
| *Rail / Ride Partner APIs* | IRCTC Authorised Partner / ONDC Mobility / Uber Deep Links | Demo schedules + separate `"Check fare in Uber"` external handoff link (excluded from rankings). | Live IRCTC / ride booking requires direct commercial/partner agreements. Opening Uber never confirms a booking. |

## Verification & Walkthrough Checklist

Run `npm run typecheck && npm test && npm run build` inside `planner/`.

Covered automated tests (`tests/*.test.ts`):
- Local Delhi NCR search, friend joining (bike ineligible, cab shared fare retained), priorities (`best` / `cheapest` / `fastest`), impossible deadlines, midnight IST rollover, inclusive budget boundary, unverified step-free / baggage limits.
- Intercity Noida → Jaipur multi-leg comparison (`rail`, `flight`, `cab`), infeasible station/airport connection buffers, and unpriced last-mile exclusion from cheapest/savings claims.
- Persistent quote expiry (`409 QUOTE_EXPIRED`), price change re-confirm (`409 PRICE_CHANGED`), double-click confirm idempotency (`deduplicated: true`), provider failure (`503`) & timeout status lookup, and partial-leg recovery (`207` preserving confirmed leg ref).
- Server-side assistant Zod validation & offline English/Hinglish deterministic fallback.

## Attributions & Assets

- **India Gate photo (`/images/delhi.jpg`):** *"Morning at India Gate"* by Sachin Ghai ([Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Morning_at_India_Gate.jpg)), cropped for display, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- **Jaipur Hawa Mahal editorial study (`/images/jaipur.jpg`):** Generated custom editorial asset for Clarion.
- **Typography (`Instrument Serif`, `DM Sans`, `Space Grotesk`):** Licensed under the SIL Open Font License, hosted locally under `public/fonts/`.
- **Papercraft vehicle miniatures & Wayfinder Bot illustrations:** Custom origami figures created for Clarion (`paper-auto.webp`, `paper-car.png`, `paper-bike.png`, `paper-train.png`, `paper-plane.png`).
