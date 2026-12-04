import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";

export const runtime = "nodejs";

const LANGUAGE: Record<string, string> = {
  uk: "Ukrainian",
  ru: "Russian",
  en: "English",
};

const MAX_LENGTH = 60;

const SYSTEM = (language: string) =>
  [
    "A person typed a city name into a weather app and the geocoder found nothing,",
    "most likely because of a typo, a missing or swapped letter, or a non-standard spelling.",
    `Reply with the most likely intended city name, spelled correctly in ${language},`,
    "on one line, without quotes, country or region.",
    "If the input does not look like a misspelled place name, reply with an empty line.",
  ].join(" ");

export async function GET(req: NextRequest) {
  const name = (req.nextUrl.searchParams.get("name") || "").trim();
  const lang = (req.nextUrl.searchParams.get("lang") || "uk").toLowerCase();
  if (!name || name.length > MAX_LENGTH) {
    return NextResponse.json({ name: "" }, { status: 400 });
  }

  const key = process.env.OPENAI_API_KEY;
  if (!key) {
    console.error(
      JSON.stringify({ severity: "ERROR", route: "/api/fix-city-name", type: "ConfigError" }),
    );
    return NextResponse.json({ name: "" }, { status: 500 });
  }

  try {
    const openai = new OpenAI({ apiKey: key, timeout: 8000, maxRetries: 0 });
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      temperature: 0,
      max_tokens: 30,
      messages: [
        { role: "system", content: SYSTEM(LANGUAGE[lang] ?? lang) },
        { role: "user", content: name },
      ],
    });
    const fixed = (completion.choices[0]?.message?.content ?? "")
      .split("\n")[0]
      .replace(/["«»]/g, "")
      .trim();
    return NextResponse.json(
      { name: fixed.length <= MAX_LENGTH ? fixed : "" },
      { headers: { "Cache-Control": "public, max-age=86400" } },
    );
  } catch (e: any) {
    console.error(
      JSON.stringify({
        severity: "ERROR",
        route: "/api/fix-city-name",
        type: "UpstreamError",
        message: e?.message,
        status: e?.status,
      }),
    );
    return NextResponse.json({ name: "" }, { status: 502 });
  }
}
