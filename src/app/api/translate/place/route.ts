import OpenAI from "openai";
import { NextResponse } from "next/server";
import reference from "./reference.json";
import { completePlace } from "./resolvePlace";
import { NAME_SCHEMA } from "./prompt";
import { translatePlace } from "./translatePlace";
import { readPlace } from "./readPlace";
import type { AskModel, Locale, PlaceInput, Reference } from "./types";

export const runtime = "nodejs";

const MODEL = "gpt-4o-mini";
const MAX_PLACES = 20;
const CACHE_LIMIT = 5000;

const cache = new Map<string, string | null>();

const remember = (key: string, value: string | null) => {
  if (cache.has(key)) cache.delete(key);
  cache.set(key, value);
  if (cache.size > CACHE_LIMIT) cache.delete(cache.keys().next().value as string);
};

const cacheKey = (locale: Locale, place: PlaceInput) =>
  `${locale}|${place.geonameId ? `g${place.geonameId}` : `${place.name}|${place.countryCode ?? place.country ?? ""}`}`;

const log = (severity: "INFO" | "ERROR", entry: Record<string, unknown>) =>
  (severity === "ERROR" ? process.stderr : process.stdout).write(
    `${JSON.stringify({ severity, where: "translate/place", ...entry })}\n`,
  );

const modelAsker = (openai: OpenAI, signal: AbortSignal): AskModel => async (messages) => {
  const completion = await openai.chat.completions.create(
    {
      model: MODEL,
      temperature: 0,
      max_tokens: 200,
      messages,
      response_format: {
        type: "json_schema",
        json_schema: { name: "place_name", schema: NAME_SCHEMA as any, strict: true },
      },
    },
    { signal },
  );
  return completion.choices[0]?.message?.content ?? "";
};

export async function POST(req: Request) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    log("ERROR", { reason: "NO_OPENAI_API_KEY" });
    return NextResponse.json({ error: "server_misconfig" }, { status: 500 });
  }

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "bad_json" }, { status: 400 });
  }

  const locale: Locale | null = body?.locale === "uk" || body?.locale === "ru" ? body.locale : null;
  if (!locale) return NextResponse.json({ error: "bad_locale" }, { status: 400 });
  if (!Array.isArray(body?.places)) return NextResponse.json({ names: {} });
  if (body.places.length > MAX_PLACES)
    return NextResponse.json({ error: `Too many places (>${MAX_PLACES})` }, { status: 413 });

  const places = body.places.map(readPlace).filter(Boolean) as PlaceInput[];
  const openai = new OpenAI({ apiKey, timeout: 15_000, maxRetries: 1 });
  const ask = modelAsker(openai, req.signal as AbortSignal);
  const names: Record<string, string | null> = {};

  await Promise.all(
    places.map(async (raw) => {
      const hit = cache.get(cacheKey(locale, raw));
      if (hit !== undefined) {
        names[raw.key] = hit;
        return;
      }
      try {
        const place = await completePlace(raw);
        const outcome = await translatePlace(place, locale, reference as Reference, ask);
        const value = outcome.kind === "source" ? null : outcome.name;
        if (outcome.kind !== "accepted")
          log("INFO", { outcome: outcome.kind, geonameId: place.geonameId, locale });
        remember(cacheKey(locale, raw), value);
        names[raw.key] = value;
      } catch (e: any) {
        log("ERROR", { geonameId: raw.geonameId, name: e?.name, status: e?.status, message: e?.message });
      }
    }),
  );

  return NextResponse.json({ names });
}
