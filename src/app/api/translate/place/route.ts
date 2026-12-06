import { NextResponse } from "next/server";
import { isConfigured, labelPlacesOnServer } from "./server";
import { readPlace } from "./readPlace";
import type { Locale, PlaceInput } from "./types";

export const runtime = "nodejs";

const MAX_PLACES = 20;

export async function POST(req: Request) {
  if (!isConfigured()) {
    process.stderr.write(
      `${JSON.stringify({ severity: "ERROR", where: "translate/place", reason: "NO_OPENAI_API_KEY" })}\n`,
    );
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
  if (!Array.isArray(body?.places)) return NextResponse.json({ names: {}, regions: {} });
  if (body.places.length > MAX_PLACES)
    return NextResponse.json({ error: `Too many places (>${MAX_PLACES})` }, { status: 413 });

  const places = body.places.map(readPlace).filter(Boolean) as PlaceInput[];
  const labels = await labelPlacesOnServer(places, locale, req.signal as AbortSignal);
  return NextResponse.json(labels);
}
