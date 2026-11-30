import { StoredCity } from "@/app/(components)/MyCities/types";
import { cleanText } from "@/app/(components)/Invite/inviteLink";
import { readGeonameId } from "@/app/(components)/MyCities/utils/sameCity";
import { CITY_MAX_LENGTH } from "@/app/(components)/Compare/utils/compareText";
import { coarsenPoint } from "@/utils/coordinates";

const parse = (raw: string | undefined): StoredCity | null => {
  if (!raw) return null;
  let value: any;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  const lat = Number(value?.lat);
  const lon = Number(value?.lon);
  const cityLabel = cleanText(value?.cityLabel || value?.cityEn, CITY_MAX_LENGTH);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || !cityLabel) return null;
  if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;

  const city: StoredCity = coarsenPoint({ cityLabel, lat, lon });
  if (typeof value?.country === "string") city.country = value.country;
  const geonameId = readGeonameId(value?.geonameId);
  if (geonameId) city.geonameId = geonameId;
  return city;
};

export const readOwnPlace = (
  latest: string | undefined,
  first: string | undefined,
): StoredCity | null => parse(latest) ?? parse(first);
