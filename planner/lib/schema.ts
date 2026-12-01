import { z } from "zod";
import type { TripInput } from "./planner";

const time = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/, "Choose a valid time.");
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a valid date.").refine(value => {
  const parsed = new Date(value + "T12:00:00Z");
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}, "Choose a valid calendar date.");

export const tripSchema = z.object({
  from: z.string().trim().max(200),
  to: z.string().trim().max(200),
  date,
  startTime: time,
  timeMode: z.enum(["depart-by", "arrive-by"]),
  timeLimit: time.nullable(),
  limitDayOffset: z.union([z.literal(0), z.literal(1)]).optional(),
  passengers: z.number().int().min(1).max(12),
  bags: z.number().int().min(0).max(12),
  budget: z
    .number()
    .min(0)
    .max(1_000_000)
    .refine(value => Math.abs(Math.round(value * 100) - value * 100) < 0.000001, "Use up to two decimal places.")
    .nullable(),
  stepFree: z.boolean(),
  priority: z.enum(["best", "cheapest", "fastest"]),
  firstMileMode: z.enum(["auto", "cab", "bike"]).optional(),
  lastMileQuote: z.enum(["known", "unknown"]).optional(),
}).strict() satisfies z.ZodType<TripInput>;

export const searchSchema = z.object({ trip: tripSchema }).strict();

export const assistantSchema = z.object({
  question: z.string().trim().min(1).max(600),
  trip: tripSchema,
  selectedMode: z.enum(["bike", "auto", "cab", "rail", "flight"]).nullable().optional(),
}).strict();

export const bookingQuoteSchema = z.object({
  trip: tripSchema,
  mode: z.enum(["bike", "auto", "cab", "rail", "flight"]),
  previousQuoteId: z.string().trim().max(80).optional(),
  simulatePriceChangeMinor: z.number().int().min(-500000).max(500000).optional(),
  simulateExpired: z.boolean().optional(),
}).strict();

export const bookingConfirmSchema = z.object({
  quoteId: z.string().trim().min(1).max(80),
  idempotencyKey: z.string().trim().min(8).max(120),
  confirmedTotalMinor: z.number().int().nonnegative(),
  passengerName: z.string().trim().min(2).max(100),
  contactEmail: z.string().trim().email().max(120),
  simulateFailureMode: z.enum(["none", "second_leg_fail", "timeout", "provider_down"]).optional(),
}).strict();
