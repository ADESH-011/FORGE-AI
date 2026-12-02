import type { Mode } from "./planner";

export interface ModeMediaInfo {
  src: string;
  alt: string;
  shortLabel: string;
  sampleSummary: string;
  corridorHint: "delhi-local" | "noida-jaipur";
}

export const MODE_MEDIA: Record<Mode, ModeMediaInfo> = {
  auto: {
    src: "/images/paper-auto.webp",
    alt: "Handcrafted origami auto-rickshaw miniature",
    shortLabel: "Auto",
    sampleSummary: "Auto ₹150 · 33 min",
    corridorHint: "delhi-local",
  },
  cab: {
    src: "/images/paper-car.png",
    alt: "Handcrafted origami city taxi cab miniature",
    shortLabel: "Car / Cab",
    sampleSummary: "Delhi ₹240 · Jaipur ₹4,970",
    corridorHint: "delhi-local",
  },
  bike: {
    src: "/images/paper-bike.png",
    alt: "Handcrafted origami bike taxi miniature",
    shortLabel: "Bike",
    sampleSummary: "Bike ₹95 · 23 min",
    corridorHint: "delhi-local",
  },
  rail: {
    src: "/images/paper-train.png",
    alt: "Handcrafted origami express train locomotive miniature",
    shortLabel: "Train",
    sampleSummary: "NDLS -> JP ₹2,491.30 (2 pax)",
    corridorHint: "noida-jaipur",
  },
  flight: {
    src: "/images/paper-plane.png",
    alt: "Handcrafted origami commercial airplane miniature",
    shortLabel: "Plane",
    sampleSummary: "DEL -> JAI ₹8,210 (2 pax)",
    corridorHint: "noida-jaipur",
  },
};

export const FLEET_MODES: readonly Mode[] = ["auto", "cab", "bike", "rail", "flight"];
