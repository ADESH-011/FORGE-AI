import { randomUUID } from "node:crypto";
import {
  buildOfflineAssistantReply,
  inferModeFromText,
  runCompareJourneysTool,
  runGetFareRulesTool,
  runPrepareBookingTool,
  runSearchJourneysTool,
  type AssistantReply,
} from "../../../lib/assistant";
import type { JourneyResult, Mode, TripInput } from "../../../lib/planner";
import { assistantSchema } from "../../../lib/schema";

export const runtime = "nodejs";
const maxBody = 8192;
const windowMs = 60_000;
const requestsPerMinute = 90;
const sessionRequestsPerMinute = 30;
const sessions = new Map<string, number>();
let windowStart = Date.now();
let requests = 0;

const geminiTools = [
  {
    functionDeclarations: [
      {
        name: "searchJourneys",
        description: "Search deterministic door-to-door journey options for the structured trip input.",
        parameters: {
          type: "OBJECT",
          properties: {
            date: { type: "STRING" },
            startTime: { type: "STRING" },
            passengers: { type: "INTEGER" },
            bags: { type: "INTEGER" },
            budget: { type: "NUMBER" },
            stepFree: { type: "BOOLEAN" },
            priority: { type: "STRING", enum: ["best", "cheapest", "fastest"] },
          },
        },
      },
      {
        name: "compareJourneys",
        description: "Compare eligible journey modes with cheapest, fastest, best fit and trade-off explanation.",
        parameters: {
          type: "OBJECT",
          properties: {
            priority: { type: "STRING", enum: ["best", "cheapest", "fastest"] },
            passengers: { type: "INTEGER" },
            bags: { type: "INTEGER" },
          },
        },
      },
      {
        name: "getFareRules",
        description: "Retrieve capacity, baggage limits, data source environment, and booking terms for a mode.",
        parameters: {
          type: "OBJECT",
          properties: {
            mode: { type: "STRING", enum: ["bike", "auto", "cab", "rail", "flight"] },
          },
        },
      },
      {
        name: "prepareBooking",
        description: "Prepare a non-binding booking review summary for the user to inspect in the confirmation dialog.",
        parameters: {
          type: "OBJECT",
          properties: {
            mode: { type: "STRING", enum: ["bike", "auto", "cab", "rail", "flight"] },
          },
        },
      },
    ],
  },
];

type GeminiPart = {
  text?: string;
  functionCall?: { name: string; args?: Record<string, unknown> };
};

interface GeminiResponse {
  candidates?: Array<{
    content?: {
      parts?: GeminiPart[];
    };
  }>;
}

async function askGeminiWithTools(
  apiKey: string,
  question: string,
  trip: TripInput,
  selectedMode?: Mode | null
): Promise<AssistantReply | null> {
  const endpoint = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";
  const systemPrompt = [
    "You are Clarion Wayfinder, an India-first travel assistant supporting English and Hinglish.",
    "Never invent fares, pickup times, availability, cancellation policies, or booking references from memory.",
    "Always use tools (searchJourneys, compareJourneys, getFareRules, prepareBooking) for trip facts.",
    "Never confirm or pay for a booking inside chat; instruct the user to use the Review & book screen.",
    "Remember Uber is excluded from competitor comparisons and is only a separate handoff.",
    `Current trip JSON: ${JSON.stringify(trip)}. Selected mode: ${selectedMode ?? "none"}.`,
  ].join(" ");

  const firstPayload = {
    systemInstruction: { parts: [{ text: systemPrompt }] },
    contents: [{ role: "user", parts: [{ text: question }] }],
    tools: geminiTools,
  };

  const firstRes = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify(firstPayload),
    signal: AbortSignal.timeout(8000),
  });

  if (!firstRes.ok) return null;
  const firstJson = (await firstRes.json()) as GeminiResponse;
  const firstParts = firstJson.candidates?.[0]?.content?.parts ?? [];
  const calls = firstParts.filter(part => Boolean(part.functionCall));

  let mutatedTrip: TripInput | null = null;
  let latestResult: JourneyResult | null = null;
  let reviewMode: Mode | null = null;

  if (calls.length === 0) {
    const plain = firstParts
      .map(part => part.text ?? "")
      .join(" ")
      .trim();
    if (!plain) return null;
    return { mode: "gemini", answer: plain, nextTrip: null, result: null, reviewMode: null };
  }

  const functionResponses: Array<{ functionResponse: { name: string; response: unknown } }> = [];

  for (const part of calls) {
    const call = part.functionCall!;
    const rawArgs = (call.args ?? {}) as Record<string, unknown>;
    const mergedTrip: TripInput = {
      ...trip,
      ...(typeof rawArgs.date === "string" ? { date: rawArgs.date } : {}),
      ...(typeof rawArgs.startTime === "string" ? { startTime: rawArgs.startTime } : {}),
      ...(typeof rawArgs.passengers === "number" ? { passengers: rawArgs.passengers } : {}),
      ...(typeof rawArgs.bags === "number" ? { bags: rawArgs.bags } : {}),
      ...(rawArgs.budget === null || typeof rawArgs.budget === "number" ? { budget: rawArgs.budget } : {}),
      ...(typeof rawArgs.stepFree === "boolean" ? { stepFree: rawArgs.stepFree } : {}),
      ...(rawArgs.priority === "best" || rawArgs.priority === "cheapest" || rawArgs.priority === "fastest"
        ? { priority: rawArgs.priority }
        : {}),
    };

    if (call.name === "searchJourneys" || call.name === "compareJourneys") {
      if (JSON.stringify(mergedTrip) !== JSON.stringify(trip)) {
        mutatedTrip = mergedTrip;
      }
      const toolOutput =
        call.name === "searchJourneys"
          ? runSearchJourneysTool({ trip: mergedTrip })
          : runCompareJourneysTool({ trip: mergedTrip });
      if (!("error" in toolOutput)) {
        latestResult = buildOfflineAssistantReply(question, mergedTrip, null, selectedMode).result;
      }
      functionResponses.push({ functionResponse: { name: call.name, response: toolOutput } });
    } else if (call.name === "getFareRules") {
      const requestedMode =
        rawArgs.mode === "bike" ||
        rawArgs.mode === "auto" ||
        rawArgs.mode === "cab" ||
        rawArgs.mode === "rail" ||
        rawArgs.mode === "flight"
          ? rawArgs.mode
          : inferModeFromText(question) ?? selectedMode ?? null;
      const toolOutput = runGetFareRulesTool({ trip: mutatedTrip ?? trip, mode: requestedMode });
      functionResponses.push({ functionResponse: { name: call.name, response: toolOutput } });
    } else if (call.name === "prepareBooking") {
      const requestedMode =
        rawArgs.mode === "bike" ||
        rawArgs.mode === "auto" ||
        rawArgs.mode === "cab" ||
        rawArgs.mode === "rail" ||
        rawArgs.mode === "flight"
          ? rawArgs.mode
          : inferModeFromText(question) ?? selectedMode ?? null;
      const toolOutput = runPrepareBookingTool({ trip: mutatedTrip ?? trip, mode: requestedMode });
      if ("readyForReview" in toolOutput && toolOutput.readyForReview && "mode" in toolOutput && toolOutput.mode) {
        reviewMode = toolOutput.mode;
      }
      functionResponses.push({ functionResponse: { name: call.name, response: toolOutput } });
    }
  }

  const secondPayload = {
    systemInstruction: { parts: [{ text: systemPrompt }] },
    contents: [
      { role: "user", parts: [{ text: question }] },
      { role: "model", parts: firstParts },
      { role: "user", parts: functionResponses },
    ],
    tools: geminiTools,
  };

  const secondRes = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify(secondPayload),
    signal: AbortSignal.timeout(8000),
  });

  if (!secondRes.ok) return null;
  const secondJson = (await secondRes.json()) as GeminiResponse;
  const finalText = (secondJson.candidates?.[0]?.content?.parts ?? [])
    .map(part => part.text ?? "")
    .join(" ")
    .trim();

  if (!finalText) return null;

  return {
    mode: "gemini",
    answer: finalText,
    nextTrip: mutatedTrip,
    result: latestResult,
    reviewMode,
  };
}

export async function POST(request: Request): Promise<Response> {
  const now = Date.now();
  if (now - windowStart >= windowMs) {
    requests = 0;
    sessions.clear();
    windowStart = now;
  }
  const headers: Record<string, string> = { "Cache-Control": "no-store" };
  const response = (payload: unknown, status = 200) => Response.json(payload, { status, headers });
  const limited = () => {
    headers["Retry-After"] = String(Math.max(1, Math.ceil((windowStart + windowMs - now) / 1000)));
    return response({ error: "Too many assistant questions. Try again in a minute." }, 429);
  };

  if (++requests > requestsPerMinute) return limited();
  const supplied = request.headers.get("cookie")?.match(/(?:^|;\s*)clarion_assistant=([a-f0-9-]{36})(?:;|$)/i)?.[1];
  let sessionId = supplied;
  if (!sessionId || !sessions.has(sessionId)) {
    sessionId = randomUUID();
    const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
    headers["Set-Cookie"] = `clarion_assistant=${sessionId}; HttpOnly; SameSite=Strict; Path=/api/assistant; Max-Age=60${secure}`;
  }
  const count = (sessions.get(sessionId) ?? 0) + 1;
  sessions.set(sessionId, count);
  if (count > sessionRequestsPerMinute) return limited();

  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    return response({ error: "Send a JSON assistant request." }, 415);
  }
  if (Number(request.headers.get("content-length")) > maxBody) {
    return response({ error: "Assistant request is too large." }, 413);
  }
  const reader = request.body?.getReader();
  if (!reader) return response({ error: "An assistant payload is required." }, 400);

  const decoder = new TextDecoder();
  let length = 0;
  let body = "";

  try {
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      length += part.value.byteLength;
      if (length > maxBody) {
        await reader.cancel();
        return response({ error: "Assistant request is too large." }, 413);
      }
      body += decoder.decode(part.value, { stream: true });
    }
    const parsed = assistantSchema.safeParse(JSON.parse(body + decoder.decode()));
    if (!parsed.success) {
      return response({ error: parsed.error.issues[0]?.message ?? "Check the assistant question and trip fields." }, 422);
    }

    const { question, trip, selectedMode } = parsed.data;
    const apiKey = process.env.GEMINI_API_KEY?.trim();

    if (apiKey) {
      try {
        const geminiReply = await askGeminiWithTools(apiKey, question, trip, selectedMode);
        if (geminiReply) return response(geminiReply);
      } catch {
        // Fall through cleanly to offline deterministic helper
      }
    }

    const offline = buildOfflineAssistantReply(question, trip, null, selectedMode);
    return response({ mode: "offline", ...offline } satisfies AssistantReply);
  } catch {
    return response({ error: "Could not read the assistant request." }, 400);
  } finally {
    reader.releaseLock();
  }
}
