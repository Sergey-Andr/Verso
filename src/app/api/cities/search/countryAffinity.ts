import type { CountryAffinity, PlacePoint, SearchSignals } from "@/services/citySearch/types";

export const RESIDENCE_WEIGHT = {
  device: 1,
  ip: 1,
  timeZone: 1,
} as const;

export const INTEREST_WEIGHT = {
  latest: 0.5,
  language: 0.5,
} as const;

export const SAVED_FIRST_WEIGHT = 0.5;

export const AFFINITY_CEILING = 2.5;
export const AFFINITY_SCALE = 1.5;

type Source = keyof typeof RESIDENCE_WEIGHT | keyof typeof INTEREST_WEIGHT;

const WEIGHT: Record<Source, number> = { ...RESIDENCE_WEIGHT, ...INTEREST_WEIGHT };

export const savedWeight = (count: number) => 2 * SAVED_FIRST_WEIGHT * (1 - 0.5 ** count);

export const affinityBonus = (evidence: number) =>
  AFFINITY_CEILING * (1 - Math.exp(-evidence / AFFINITY_SCALE));

export type AffinityInput = {
  signals: SearchSignals;
  ipCountry: string | null;
  acceptLanguage: string | null;
  timeZones: Record<string, string>;
  countryAt: (point: PlacePoint) => string | null;
};

export const languageRegions = (header: string | null): string[] => {
  if (!header) return [];
  const regions = header
    .split(",")
    .map((part) => part.split(";")[0].trim())
    .map((tag) => /^[a-z]{2,3}-([a-z]{2})(?:-|$)/i.exec(tag)?.[1]?.toUpperCase())
    .filter((region): region is string => !!region);
  return [...new Set(regions)];
};

const points = (value: unknown): PlacePoint[] =>
  Array.isArray(value)
    ? value.filter(
        (p): p is PlacePoint =>
          !!p && Number.isFinite(p.lat) && Number.isFinite(p.lon),
      )
    : [];

export const countryAffinity = (input: AffinityInput): CountryAffinity => {
  const bySource = new Map<string, Set<Source>>();
  const add = (country: string | null | undefined, source: Source) => {
    if (!country) return;
    const sources = bySource.get(country) ?? new Set<Source>();
    sources.add(source);
    bySource.set(country, sources);
  };

  const { signals } = input;
  add(input.ipCountry, "ip");
  if (signals.timeZone) add(input.timeZones[signals.timeZone], "timeZone");
  for (const region of languageRegions(input.acceptLanguage)) add(region, "language");
  for (const point of points(signals.device ? [signals.device] : [])) add(input.countryAt(point), "device");
  const saved = new Map<string, number>();
  for (const point of points(signals.savedPlaces)) {
    const country = input.countryAt(point);
    if (country) saved.set(country, (saved.get(country) ?? 0) + 1);
  }
  for (const point of points(signals.latest ? [signals.latest] : [])) add(input.countryAt(point), "latest");

  const affinity: CountryAffinity = {};
  for (const country of new Set([...bySource.keys(), ...saved.keys()])) {
    let evidence = savedWeight(saved.get(country) ?? 0);
    for (const source of bySource.get(country) ?? []) evidence += WEIGHT[source];
    affinity[country] = affinityBonus(evidence);
  }
  return affinity;
};
