export const ZONE = "Asia/Kolkata";
export const ORIGIN = "New Delhi Railway Station, Ajmeri Gate";
export const DESTINATION = "India Habitat Centre, Gate 3";
export const JAIPUR_ORIGIN = "Noida Sector 62";
export const JAIPUR_DESTINATION = "C-Scheme, Jaipur";

export type RideMode = "bike" | "auto" | "cab";
export type Mode = RideMode | "rail" | "flight";

export interface DemoRide {
  mode: RideMode;
  label: string;
  farePaise: number;
  waitMinutes: number;
  rideMinutes: number;
  capacity: number;
  bagCapacity: number;
}

export interface ProviderCapability {
  id: string;
  name: string;
  environment: "demo" | "sandbox" | "estimated" | "live";
  canSearch: boolean;
  canQuote: boolean;
  canCompare: boolean;
  canHandoff: boolean;
  canBook: boolean;
  canLookupStatus: boolean;
  supportedCorridors: string[];
  requiresApprovalForLive: boolean;
  notes: string;
}

const delhiRides: readonly DemoRide[] = [
  { mode: "bike", label: "Bike taxi", farePaise: 9500, waitMinutes: 0, rideMinutes: 23, capacity: 1, bagCapacity: 0 },
  { mode: "auto", label: "Auto-rickshaw", farePaise: 15000, waitMinutes: 3, rideMinutes: 30, capacity: 2, bagCapacity: 1 },
  { mode: "cab", label: "Cab", farePaise: 24000, waitMinutes: 5, rideMinutes: 23, capacity: 3, bagCapacity: 2 },
];

export const NOIDA_FIRST_MILE_OPTIONS = {
  ndls: {
    bike: { label: "First-mile bike taxi", waitMinutes: 3, rideMinutes: 38, farePaise: 14900, capacity: 1, bagCapacity: 0 },
    auto: { label: "First-mile auto-rickshaw", waitMinutes: 5, rideMinutes: 46, farePaise: 28500, capacity: 3, bagCapacity: 2 },
    cab: { label: "First-mile cab", waitMinutes: 7, rideMinutes: 42, farePaise: 48000, capacity: 4, bagCapacity: 3 },
  },
  delAirport: {
    bike: { label: "Airport bike taxi", waitMinutes: 4, rideMinutes: 44, farePaise: 21500, capacity: 1, bagCapacity: 0 },
    auto: { label: "Airport auto-rickshaw", waitMinutes: 6, rideMinutes: 58, farePaise: 41000, capacity: 3, bagCapacity: 2 },
    cab: { label: "Airport cab", waitMinutes: 7, rideMinutes: 52, farePaise: 64000, capacity: 4, bagCapacity: 3 },
  },
} as const;

export const JAIPUR_CORRIDOR = {
  origin: JAIPUR_ORIGIN,
  destination: JAIPUR_DESTINATION,
  rail: {
    provider: "Indian Railways (Demo schedule)",
    stationOrigin: "New Delhi Railway Station (NDLS)",
    stationDestination: "Jaipur Junction (JP)",
    minBoardingBufferMinutes: 20,
    scheduledDepartures: ["10:30", "17:20"] as const,
    railMinutes: 275,
    farePerPassengerPaise: 91500,
    mandatoryFeeFlatPaise: 4130,
    capacity: 12,
    bagCapacity: 12,
    lastMileWaitMinutes: 5,
    lastMileRideMinutes: 14,
    lastMileFarePaise: 14000,
  },
  flight: {
    provider: "Clarion Air Sandbox (DEL → JAI)",
    airportOrigin: "Indira Gandhi International Airport (DEL)",
    airportDestination: "Jaipur International Airport (JAI)",
    airportSecurityMinutes: 90,
    scheduledDepartures: ["11:55", "18:45"] as const,
    flightMinutes: 55,
    farePerPassengerPaise: 319000,
    mandatoryFeePerPassengerPaise: 45000,
    capacity: 9,
    bagCapacity: 9,
    arrivalTransferMinutes: 18,
    lastMileRideMinutes: 24,
    lastMileFarePaise: 29000,
  },
  directCab: {
    provider: "Intercity Highway Cab (Demo)",
    waitMinutes: 12,
    rideMinutes: 268,
    fareVehiclePaise: 465000,
    tollFlatPaise: 32000,
    capacity: 4,
    bagCapacity: 3,
  },
} as const;

export const localDemoProvider = {
  name: "Clarion seeded Delhi NCR & Jaipur demo",
  source: "local-demo-provider",
  coverage: { from: ORIGIN, to: DESTINATION },
  capability: {
    id: "local-demo",
    name: "Clarion Demo Transit & Rail/Ride Adapter",
    environment: "demo",
    canSearch: true,
    canQuote: true,
    canCompare: true,
    canHandoff: false,
    canBook: false,
    canLookupStatus: false,
    supportedCorridors: [
      `${ORIGIN} -> ${DESTINATION}`,
      `${JAIPUR_ORIGIN} -> ${JAIPUR_DESTINATION}`,
    ],
    requiresApprovalForLive: true,
    notes: "Runs locally with zero accounts or credentials; uses explicitly labelled demo fares.",
  } satisfies ProviderCapability,
  search(): DemoRide[] {
    return delhiRides.map(ride => ({ ...ride }));
  },
};

export const providerCapabilities: ProviderCapability[] = [
  localDemoProvider.capability,
  {
    id: "google-routes",
    name: "Google Routes API v2",
    environment: "estimated",
    canSearch: true,
    canQuote: false,
    canCompare: true,
    canHandoff: false,
    canBook: false,
    canLookupStatus: false,
    supportedCorridors: ["All serviceable road addresses across India (when GOOGLE_ROUTES_API_KEY is configured)"],
    requiresApprovalForLive: false,
    notes: "Supplies traffic-aware road durations and distance meters via routes.googleapis.com/directions/v2:computeRoutes.",
  },
  {
    id: "duffel-sandbox",
    name: "Duffel Flights API (Test Mode)",
    environment: "sandbox",
    canSearch: true,
    canQuote: true,
    canCompare: true,
    canHandoff: false,
    canBook: true,
    canLookupStatus: true,
    supportedCorridors: ["DEL <-> JAI and domestic Indian airports supported in Duffel test inventory"],
    requiresApprovalForLive: true,
    notes: "Uses duffel_test_ tokens for offer search, refresh, order creation, and order status lookup without real charges.",
  },
  {
    id: "uber-handoff",
    name: "Uber Rider Deep Link Handoff",
    environment: "live",
    canSearch: false,
    canQuote: false,
    canCompare: false,
    canHandoff: true,
    canBook: false,
    canLookupStatus: false,
    supportedCorridors: ["Major Indian metro areas served by Uber"],
    requiresApprovalForLive: true,
    notes: "Prefilled external rider handoff only; excluded from Clarion comparisons and not a confirmed booking.",
  },
];
