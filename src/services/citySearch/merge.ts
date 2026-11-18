import { normalizeName } from "@/services/citySearch/normalize";
import { rankResults } from "@/services/citySearch/rank";
import { EXCLUDED_COUNTRIES } from "@/services/citySearch/countries";
import type { CountryAffinity, LocalCandidate } from "@/services/citySearch/types";

export type GeocoderPlace = {
  id: number;
  name: string;
  country_code: string;
  population?: number;
};

export type MergedEntry<T> = {
  id: number;
  countryCode: string;
  population: number;
  typos: number;
  whole: boolean;
  place: T | null;
};

const geocoderMatch = (query: string, name: string) => {
  const q = normalizeName(query);
  const n = normalizeName(name);
  return { typos: 0, whole: n === q };
};

export const mergeCandidates = <T extends GeocoderPlace>(
  query: string,
  geocoder: T[],
  local: LocalCandidate[],
  affinity: CountryAffinity,
): MergedEntry<T>[] => {
  const byId = new Map<number, MergedEntry<T>>();

  for (const place of geocoder) {
    if (EXCLUDED_COUNTRIES.includes(place.country_code)) continue;
    byId.set(place.id, {
      id: place.id,
      countryCode: place.country_code,
      population: place.population ?? 0,
      ...geocoderMatch(query, place.name),
      place,
    });
  }

  for (const candidate of local) {
    const known = byId.get(candidate.id);
    if (!known) {
      byId.set(candidate.id, { ...candidate, place: null });
      continue;
    }
    const localBetter =
      candidate.typos < known.typos ||
      (candidate.typos === known.typos && candidate.whole && !known.whole);
    if (localBetter) {
      known.typos = candidate.typos;
      known.whole = candidate.whole;
    }
    if (!known.population) known.population = candidate.population;
  }

  return rankResults([...byId.values()], affinity);
};
