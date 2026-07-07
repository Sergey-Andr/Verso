import { CitiesSummary } from "@/app/(pages)/Home/types/citiesSummary";
import { CITIES } from "@/constants/apiRequests";

// Модалка поиска монтируется только при открытии; кэш на уровне модуля
// не даёт перезапрашивать сводку городов при каждом повторном открытии.
const CACHE_TTL_MS = 10 * 60 * 1000;
const cache = new Map<string, { at: number; data: CitiesSummary }>();

export async function fetchCitiesSummary(
  language: string,
): Promise<CitiesSummary> {
  const hit = cache.get(language);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.data;

  const res = await fetch("/api/cities/summary", {
    method: "POST",
    body: JSON.stringify({ cities: CITIES, language }),
  });
  const { body } = await res.json();
  if (Array.isArray(body) && body.length) {
    cache.set(language, { at: Date.now(), data: body });
  }
  return body;
}
