import { fetchDetailedSummary } from "@/services/forecast";
import { numberOrNull } from "@/utils/numberOrNull";
import { resolveIsNight } from "@/utils/dayNight";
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

  const weather: SignedWeather = {
    temperature: Number(summary.temperature),
    weatherCode: Number(summary.weatherCode),
    windSpeed: Number(summary.windSpeed) || 0,
    isNight: resolveIsNight({
      lat,
      lon,
      timezone: summary.timezone,
      utcOffsetSeconds: summary.utcOffsetSeconds,
    }),
    windNow: summary.windNow,
    apparentTemperature: summary.apparentTemperature,
    humidity: summary.humidity,
    uvIndexMax: summary.uvIndexMax,
    tempMin: numberOrNull(summary.tempMin),
    tempMax: numberOrNull(summary.tempMax),
    precipitation: numberOrNull(summary.precipitation),
  };

  const slot = currentSlot();

  return Response.json(
    { ...weather, slot, signature: signWeather(lat, lon, weather, slot) },
    {
      headers: {
        "Cache-Control":
          "public, max-age=0, s-maxage=900, stale-while-revalidate=900",
      },
    },
  );
}
