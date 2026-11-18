import type { CountryAffinity, PlacePoint, SearchSignals } from "@/services/citySearch/types";

export const SIGNAL_WEIGHT = {
  device: 1,
  ownPlace: 1,
  ip: 1,
  timeZone: 1,
  savedPlace: 0.5,
  latest: 0.5,
  language: 0.5,
} as const;

export const AFFINITY_CAP = 2.5;

type Source = keyof typeof SIGNAL_WEIGHT;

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
  for (const point of points(signals.ownPlaces)) add(input.countryAt(point), "ownPlace");
  for (const point of points(signals.savedPlaces)) add(input.countryAt(point), "savedPlace");
  for (const point of points(signals.latest ? [signals.latest] : [])) add(input.countryAt(point), "latest");

  const affinity: CountryAffinity = {};
  for (const [country, sources] of bySource) {
    let sum = 0;
    for (const source of sources) sum += SIGNAL_WEIGHT[source];
    affinity[country] = Math.min(AFFINITY_CAP, sum);
  }
  return affinity;
};
