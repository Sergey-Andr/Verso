import { NextRequest } from "next/server";
import { loadIndex, searchNames, countryAt } from "@/app/api/cities/search/nameIndex";
import { loadIpTable, countryByIp } from "@/app/api/cities/search/ipCountry";
import { clientIp } from "@/app/api/cities/search/ipAddress";
import { countryAffinity } from "@/app/api/cities/search/countryAffinity";
import timezoneCountries from "@/app/api/cities/search/timezoneCountries.json";
import { rankResults } from "@/services/citySearch/rank";
import type { SearchSignals } from "@/services/citySearch/types";

export const runtime = "nodejs";

const LOCAL_LIMIT = 40;
const MAX_QUERY = 80;

export async function POST(req: NextRequest) {
  let body: { q?: unknown; signals?: SearchSignals };
  try {
    body = await req.json();
  } catch {
    return new Response("Bad JSON", { status: 400 });
  }
  const q = typeof body.q === "string" ? body.q.slice(0, MAX_QUERY) : "";
  const signals: SearchSignals = body.signals && typeof body.signals === "object" ? body.signals : {};

  const index = loadIndex();
  const ipTable = loadIpTable();

  const affinity = countryAffinity({
    signals,
    ipCountry: ipTable ? countryByIp(ipTable, clientIp(req.headers.get("x-forwarded-for"))) : null,
    acceptLanguage: req.headers.get("accept-language"),
    timeZones: timezoneCountries.zones as Record<string, string>,
    countryAt: (p) => (index ? countryAt(index, p.lat, p.lon) : null),
  });

  const candidates = index ? rankResults(searchNames(index, q), affinity, LOCAL_LIMIT) : [];

  return Response.json(
    { candidates, affinity, indexReady: !!index },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
