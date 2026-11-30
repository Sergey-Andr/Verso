import { fetchDetailedSummary } from "@/services/forecast";
import { serializeEvents } from "@/app/(components)/Compare/utils/dayEvents";
import { sideFromSummary } from "@/app/api/compare/sideFromSummary";
import {
  currentSlot,
  SignedWeather,
  signWeather,
} from "@/app/api/compare/signature";

export const runtime = "nodejs";

const coordinate = (value: string | null, limit: number): number | null => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && Math.abs(parsed) <= limit ? parsed : null;
};

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const lat = coordinate(params.get("lat"), 90);
  const lon = coordinate(params.get("lon"), 180);
  const city = (params.get("city") ?? "").trim().slice(0, 40);

  if (lat === null || lon === null || !city) {
    return new Response("bad request", { status: 400 });
  }

  let summary;
  try {
    summary = await fetchDetailedSummary({ lat, lon, city, extended: true });
  } catch {
    return new Response("forecast unavailable", { status: 503 });
  }

  if (
    !Number.isFinite(summary.weatherCode) ||
    !Number.isFinite(summary.temperature)
  ) {
    return new Response("forecast unavailable", { status: 503 });
  }

  const { facts, events } = sideFromSummary(summary, lat, lon);

  const weather: SignedWeather = {
    temperature: facts.temperature,
    weatherCode: facts.weatherCode,
    windSpeed: facts.windSpeed,
    isNight: facts.isNight,
    windNow: facts.windNow ?? null,
    apparentTemperature: facts.apparentTemperature ?? null,
    humidity: facts.humidity ?? null,
    uvIndexMax: facts.uvIndexMax ?? null,
    tempMin: facts.tempMin ?? null,
    tempMax: facts.tempMax ?? null,
    precipitation: facts.precipitation ?? null,
    gusts: facts.gusts ?? null,
    snowDepth: facts.snowDepth ?? null,
    utcOffset: facts.utcOffset ?? null,
    events: serializeEvents(events),
  };

  const slot = currentSlot();

  return Response.json(
    {
      ...weather,
      countryCode: facts.countryCode ?? null,
      slot,
      signature: signWeather(lat, lon, weather, slot),
    },
    {
      headers: {
        "Cache-Control":
          "public, max-age=0, s-maxage=900, stale-while-revalidate=900",
      },
    },
  );
}
