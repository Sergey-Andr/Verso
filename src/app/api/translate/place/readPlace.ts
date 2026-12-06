import type { PlaceInput } from "./types";

const MAX_NAME_LENGTH = 200;

const toNumber = (value: unknown) => {
  const n = typeof value === "string" ? Number(value) : value;
  return typeof n === "number" && Number.isFinite(n) ? n : undefined;
};

const toText = (value: unknown) =>
  typeof value === "string" && value.trim() ? value.trim() : undefined;

export const readPlace = (raw: any): PlaceInput | null => {
  const key = toText(raw?.key);
  const name = toText(raw?.name);
  const lat = toNumber(raw?.lat);
  const lon = toNumber(raw?.lon);
  if (!key || !name || name.length > MAX_NAME_LENGTH) return null;
  const admin = toText(raw?.admin);
  return {
    key,
    name,
    lat,
    lon,
    geonameId: toNumber(raw?.geonameId),
    countryCode: toText(raw?.countryCode)?.toUpperCase(),
    country: toText(raw?.country),
    admin: admin && admin.length <= MAX_NAME_LENGTH ? admin : undefined,
    adminId: toNumber(raw?.adminId),
    featureCode: toText(raw?.featureCode),
    population: toNumber(raw?.population),
  };
};
