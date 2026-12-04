import { LATEST_CITY, MY_CITIES } from "@/constants";
import { getCookie, getStoredData, safeJsonParse } from "@/utils/store";

export type OwnCountries = { codes: Set<string>; names: Set<string> };

type CountryHolder = { country?: string; countryCode?: string } | null;

const normalizeName = (name: string) => name.trim().toLocaleLowerCase();

export const collectOwnCountries = (holders: CountryHolder[]): OwnCountries => {
  const codes = new Set<string>();
  const names = new Set<string>();
  for (const holder of holders) {
    if (!holder) continue;
    if (holder.countryCode) codes.add(holder.countryCode.toUpperCase());
    if (holder.country) names.add(normalizeName(holder.country));
  }
  return { codes, names };
};

export const readOwnCountries = (): OwnCountries => {
  if (typeof document === "undefined") return collectOwnCountries([]);
  const latest = safeJsonParse<CountryHolder>(getCookie(LATEST_CITY));
  const stored = getStoredData(MY_CITIES);
  const saved = Array.isArray(stored) ? (stored as CountryHolder[]) : [];
  return collectOwnCountries([latest, ...saved]);
};

export const isOwnCountry = (
  city: { country_code?: string; country?: string },
  own: OwnCountries,
) =>
  (!!city.country_code && own.codes.has(city.country_code.toUpperCase())) ||
  (!!city.country && own.names.has(normalizeName(city.country)));

export const rankByOwnCountries = <
  T extends { country_code?: string; country?: string },
>(
  cities: T[],
  own: OwnCountries,
): T[] => {
  if (!own.codes.size && !own.names.size) return cities;
  const first: T[] = [];
  const rest: T[] = [];
  for (const city of cities) (isOwnCountry(city, own) ? first : rest).push(city);
  return [...first, ...rest];
};
