export type PlaceQuery = {
  name: string;
  lat: number;
  lon: number;
  geonameId?: number;
  countryCode?: string;
  country?: string;
  admin?: string;
  adminId?: number;
  featureCode?: string;
  population?: number;
};

export type PlaceLabels = {
  names: Map<string, string>;
  regions: Map<number, string>;
};

const STALE_PREFIXES = ["ai_tr_v2:", "ai_tr_single_v1:", "place_names_v1:"];
const MAX_PER_REQUEST = 20;

export const placeKey = (place: PlaceQuery): string =>
  place.geonameId ? `g${place.geonameId}` : `${place.name}|${place.countryCode ?? place.country ?? ""}`;

let staleCleared = false;
const clearStale = () => {
  if (staleCleared || typeof window === "undefined" || typeof localStorage === "undefined") return;
  staleCleared = true;
  try {
    const stale: string[] = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (key && STALE_PREFIXES.some((p) => key.startsWith(p))) stale.push(key);
    }
    stale.forEach((key) => localStorage.removeItem(key));
  } catch {}
};

export type TranslatableItem = {
  city: string;
  lat: number;
  lon: number;
  geonameId?: number;
  countryCode?: string;
  country?: string;
  admin?: string;
  adminId?: number;
  featureCode?: string;
  population?: number;
};

export const placeQueryOf = (item: TranslatableItem): PlaceQuery => ({
  name: item.city,
  lat: item.lat,
  lon: item.lon,
  geonameId: item.geonameId,
  countryCode: item.countryCode,
  country: item.country,
  admin: item.admin,
  adminId: item.adminId,
  featureCode: item.featureCode,
  population: item.population,
});

export const withPlaceName = <T extends TranslatableItem>(item: T, labels: PlaceLabels): T => {
  const name = labels.names.get(placeKey(placeQueryOf(item)));
  const region = item.adminId ? labels.regions.get(item.adminId) : undefined;
  if (!name && !region) return item;
  return { ...item, ...(name ? { city: name } : {}), ...(region ? { admin: region } : {}) };
};

export async function translatePlaceNames(
  places: PlaceQuery[],
  locale: string,
  { signal }: { signal?: AbortSignal } = {},
): Promise<PlaceLabels> {
  clearStale();
  const labels: PlaceLabels = { names: new Map(), regions: new Map() };
  if ((locale !== "uk" && locale !== "ru") || !places.length) return labels;

  const unique = [...new Map(places.map((place) => [placeKey(place), place])).values()];
  const chunks: PlaceQuery[][] = [];
  for (let i = 0; i < unique.length; i += MAX_PER_REQUEST)
    chunks.push(unique.slice(i, i + MAX_PER_REQUEST));

  await Promise.all(
    chunks.map(async (chunk) => {
      const res = await fetch("/api/translate/place", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          locale,
          places: chunk.map((place) => ({ ...place, key: placeKey(place) })),
        }),
        signal,
      });
      if (!res.ok) throw new Error(`translate ${res.status}`);
      const body = (await res.json()) as {
        names?: Record<string, string | null>;
        regions?: Record<string, string | null>;
      };
      for (const [key, value] of Object.entries(body.names ?? {}))
        if (value) labels.names.set(key, value);
      for (const [id, value] of Object.entries(body.regions ?? {}))
        if (value) labels.regions.set(Number(id), value);
    }),
  );
  return labels;
}
