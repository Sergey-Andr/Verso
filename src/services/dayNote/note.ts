import { WeatherForecastData } from "@/types/forecast";
import { getCityClock } from "@/utils/cityTime";
import { buildDayFacts } from "@/services/dayNote/facts";
import {
  buildDayNotePrompt,
  DayNoteLang,
  parseDayNoteMessages,
} from "@/services/dayNote/prompt";

const API_URL = "https://api.anthropic.com/v1/messages";
const DEFAULT_MODEL = "claude-opus-5-5";
const MAX_ENTRIES = 2000;
const DEFAULT_MAX_PER_HOUR = 300;
const TIMEOUT_MS = 40_000;

export type DayNoteSlot = "morning" | "day" | "evening";

export const slotOf = (hour: number): DayNoteSlot | null =>
  hour < 5 || hour > 20
    ? null
    : hour < 12
      ? "morning"
      : hour < 17
        ? "day"
        : "evening";

type Entry = { messages: string[]; at: number };

const cache = new Map<string, Entry>();
const inflight = new Map<string, Promise<string[] | null>>();
let windowStart = 0;
let windowCount = 0;

export const resetDayNoteState = () => {
  cache.clear();
  inflight.clear();
  windowStart = 0;
  windowCount = 0;
};

const maxPerHour = () => {
  const n = Number(process.env.DAY_NOTE_MAX_PER_HOUR);
  return Number.isFinite(n) && n >= 0 ? n : DEFAULT_MAX_PER_HOUR;
};

const takeBudget = () => {
  const now = Date.now();
  if (now - windowStart >= 3_600_000) {
    windowStart = now;
    windowCount = 0;
  }
  if (windowCount >= maxPerHour()) return false;
  windowCount += 1;
  return true;
};

const remember = (key: string, messages: string[]) => {
  if (cache.size >= MAX_ENTRIES) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(key, { messages, at: Date.now() });
};

const hash = (text: string) => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

type AnthropicResponse = {
  stop_reason?: string;
  content?: { type: string; text?: string }[];
};

export const requestMessages = async (
  prompt: string,
  apiKey: string,
): Promise<string[] | null> => {
  const res = await fetch(API_URL, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2026-10-21",
    },
    body: JSON.stringify({
      model: process.env.DAY_NOTE_MODEL || DEFAULT_MODEL,
      max_tokens: 4000,
      messages: [{ role: "user", content: prompt }],
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) {
    console.error("day note request failed:", res.status, await res.text());
    return null;
  }
  const body = (await res.json()) as AnthropicResponse;
  if (body.stop_reason !== "end_turn") {
    console.error("day note stopped early:", body.stop_reason);
    return null;
  }
  const text = (body.content ?? [])
    .filter((b) => b.type === "text")
    .map((b) => b.text ?? "")
    .join("\n");
  const messages = parseDayNoteMessages(text);
  return messages.length ? messages : null;
};

export type DayNoteInput = {
  lat: number;
  lon: number;
  lang: DayNoteLang;
  forecast: WeatherForecastData;
};

export const getDayNote = async ({
  lat,
  lon,
  lang,
  forecast,
}: DayNoteInput): Promise<string | null> => {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return null;

  const keys = Object.keys(forecast).sort();
  const offset = forecast[keys[0]]?.utcOffsetSeconds;
  const { hour, todayKey } = getCityClock(offset);
  const slot = slotOf(hour);
  const today = forecast[todayKey];
  if (!slot || !today) return null;

  const key = `${lat.toFixed(1)},${lon.toFixed(1)}|${todayKey}|${slot}|${lang}`;
  const pick = (messages: string[]) => messages[hash(key) % messages.length];

  const hit = cache.get(key);
  if (hit) return pick(hit.messages);

  let pending = inflight.get(key);
  if (!pending) {
    const nextKey = keys[keys.indexOf(todayKey) + 1];
    const facts = buildDayFacts(
      today,
      hour,
      nextKey ? forecast[nextKey] : undefined,
    );
    if (!facts || !takeBudget()) return null;
    pending = requestMessages(buildDayNotePrompt(facts, lang), apiKey)
      .catch((error) => {
        console.error("day note failed:", error);
        return null;
      })
      .finally(() => inflight.delete(key));
    inflight.set(key, pending);
  }
  const messages = await pending;
  if (!messages) return null;
  remember(key, messages);
  return pick(messages);
};
