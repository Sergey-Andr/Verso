import { MemoryCache, type NameStore } from "./store";
import { translateNames } from "./translateNames";
import { translateRegions } from "./translateRegions";
import type { AskModel, Locale, PlaceInput, Reference, RegionInput } from "./types";

export type LabelDeps = {
  ask: AskModel;
  reference: Reference;
  store: NameStore;
  defer: (work: () => Promise<unknown>) => void;
  complete: (place: PlaceInput) => Promise<PlaceInput>;
  log?: (entry: Record<string, unknown>) => void;
};

export type Labels = {
  names: Record<string, string | null>;
  regions: Record<string, string | null>;
};

const LATIN = /[A-Za-zÀ-ɏ]/;
const FOREIGN: Record<Locale, RegExp> = { uk: /[ёъыэ]/i, ru: /[іїєґ]/i };

export const needsTranslation = (text: string | undefined, locale: Locale): boolean =>
  !!text && (LATIN.test(text) || FOREIGN[locale].test(text));

const unnumbered = new MemoryCache<string, string | null>();
const unnumberedKey = (locale: Locale, place: PlaceInput) =>
  `${locale}:${place.name}|${place.countryCode ?? place.country ?? ""}`;

const knownRegion = (region: RegionInput, locale: Locale, reference: Reference): string | null => {
  const row = (reference.regionExamples[region.countryCode ?? ""] ?? []).find(
    (r) => r[0] === region.name,
  );
  return row ? row[locale === "uk" ? 1 : 2] : null;
};

const regionsOf = (places: PlaceInput[], locale: Locale): RegionInput[] => {
  const byId = new Map<number, RegionInput>();
  for (const place of places)
    if (place.adminId && place.admin && needsTranslation(place.admin, locale))
      byId.set(place.adminId, { id: place.adminId, name: place.admin, countryCode: place.countryCode });
  return [...byId.values()];
};

const translateMissingNames = async (
  places: PlaceInput[],
  locale: Locale,
  deps: LabelDeps,
  names: Record<string, string | null>,
) => {
  const numbered = places.filter((p) => p.geonameId);
  const cached = await deps.store.read(locale, numbered.map((p) => p.geonameId as number));
  const missing: PlaceInput[] = [];
  for (const place of places) {
    if (place.geonameId && cached.has(place.geonameId)) names[place.key] = cached.get(place.geonameId) ?? null;
    else if (!place.geonameId && unnumbered.has(unnumberedKey(locale, place)))
      names[place.key] = unnumbered.get(unnumberedKey(locale, place)) ?? null;
    else missing.push(place);
  }
  if (!missing.length) return;

  const completed = await Promise.all(missing.map(deps.complete));
  const { names: translated } = await translateNames(completed, locale, deps.reference, deps.ask);
  const rows: [number, string | null][] = [];
  completed.forEach((place, i) => {
    const value = translated[i] || null;
    names[place.key] = value;
    if (place.geonameId) rows.push([place.geonameId, value]);
    else unnumbered.set(unnumberedKey(locale, place), value);
  });
  deps.defer(() => deps.store.write(locale, rows));
};

const translateMissingRegions = async (
  wanted: RegionInput[],
  locale: Locale,
  deps: LabelDeps,
  regions: Record<string, string | null>,
) => {
  if (!wanted.length) return;
  const cached = await deps.store.read(locale, wanted.map((r) => r.id));
  const missing: RegionInput[] = [];
  const rows: [number, string | null][] = [];
  for (const region of wanted) {
    const known = knownRegion(region, locale, deps.reference);
    if (cached.has(region.id)) regions[region.id] = cached.get(region.id) ?? null;
    else if (known) {
      regions[region.id] = known;
      rows.push([region.id, known]);
    } else missing.push(region);
  }
  if (missing.length) {
    const { names } = await translateRegions(missing, locale, deps.reference, deps.ask);
    missing.forEach((region, i) => {
      regions[region.id] = names[i];
      rows.push([region.id, names[i]]);
    });
  }
  if (rows.length) deps.defer(() => deps.store.write(locale, rows));
};

export const labelPlaces = async (
  places: PlaceInput[],
  locale: Locale,
  deps: LabelDeps,
): Promise<Labels> => {
  const names: Record<string, string | null> = {};
  const regions: Record<string, string | null> = {};
  const settle = async (work: Promise<void>, what: string) => {
    try {
      await work;
    } catch (e: any) {
      deps.log?.({ what, name: e?.name, status: e?.status, message: e?.message });
    }
  };
  await Promise.all([
    settle(
      translateMissingNames(places.filter((p) => needsTranslation(p.name, locale)), locale, deps, names),
      "names",
    ),
    settle(translateMissingRegions(regionsOf(places, locale), locale, deps, regions), "regions"),
  ]);
  return { names, regions };
};

export const labelRegion = async (
  region: RegionInput,
  locale: Locale,
  deps: LabelDeps,
): Promise<string | null> => {
  if (!needsTranslation(region.name, locale)) return region.name;
  const { regions } = await labelPlaces(
    [{ key: "region", name: "", admin: region.name, adminId: region.id, countryCode: region.countryCode }],
    locale,
    deps,
  );
  return regions[region.id] ?? null;
};
