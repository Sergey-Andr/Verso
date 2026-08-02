import { CitiesSummary } from "@/app/(pages)/Home/types/citiesSummary";
import { CITIES } from "@/constants/apiRequests";

const CACHE_TTL_MS = 10 * 60 * 1000;
const cache = new Map<string, { at: number; data: CitiesSummary }>();

export const isUsableCitySummary = (
  city: unknown,
): city is CitiesSummary[number] => {
  if (!city || typeof city !== "object") return false;
  const item = city as Record<string, unknown>;
  return (
    typeof item.city === "string" &&
    Number.isFinite(item.lat) &&
    Number.isFinite(item.lon) &&
    Number.isFinite(item.weatherCode) &&
    Number.isFinite(item.temperature)
  );
};

export async function fetchCitiesSummary(
  language: string,
): Promise<CitiesSummary> {
  const hit = cache.get(language);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.data;

  try {
    const res = await fetch("/api/cities/summary", {
      method: "POST",
      body: JSON.stringify({ cities: CITIES, language }),
    });
    if (!res.ok) return hit?.data ?? [];

    const { body } = await res.json();
    const usable = Array.isArray(body) ? body.filter(isUsableCitySummary) : [];
    if (!usable.length) return hit?.data ?? [];

    cache.set(language, { at: Date.now(), data: usable });
    return usable;
  } catch {
    return hit?.data ?? [];
  }
}
