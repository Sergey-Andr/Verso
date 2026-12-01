import { cache } from "react";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { LATEST_CITY } from "@/constants";
import { useTranslation } from "@/../i18n.server";
import { Language, toLanguage } from "@/constants/i18n";
import { parsePlaceAddress } from "@/services/cityAddress";
import {
  GeonamesPlace,
  fetchPlaceById,
  indexedPoint,
} from "@/services/placeLookup";

export type ResolvedPlace = {
  city: string;
  placeId: number;
  lang: Language;
  lat: number;
  lon: number;
  place: GeonamesPlace | null;
};

export const resolvePlacePage = cache(
  async (rawCity: string, rawPlace: string): Promise<ResolvedPlace | null> => {
    const address = parsePlaceAddress(rawCity, rawPlace);
    if (!address) notFound();

    const { i18n } = await useTranslation();
    const lang = toLanguage(i18n.language);
    const lookup = await fetchPlaceById(address.placeId, lang);
    if (lookup.kind === "missing") notFound();
    if (lookup.kind === "found") {
      return {
        ...address,
        lang,
        lat: lookup.place.latitude,
        lon: lookup.place.longitude,
        place: lookup.place,
      };
    }

    const point = indexedPoint(address.placeId);
    if (!point) return null;
    return {
      ...address,
      lang,
      lat: point.latitude,
      lon: point.longitude,
      place: null,
    };
  },
);

const OWN_POINT_KM = 30;
const KM_PER_DEGREE = 111;

type Point = { lat: number; lon: number };

const parseJson = (text: string): any => {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
};

const safeDecode = (raw: string): string => {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
};

const parseCookieJson = (raw: string): any =>
  parseJson(raw) ?? parseJson(safeDecode(raw)) ?? null;

const kmBetween = (a: Point, b: Point) => {
  const midLat = ((a.lat + b.lat) / 2) * (Math.PI / 180);
  return Math.hypot(
    (a.lat - b.lat) * KM_PER_DEGREE,
    (a.lon - b.lon) * KM_PER_DEGREE * Math.cos(midLat),
  );
};

export const ownPointFor = (
  raw: string | undefined,
  { placeId, lat, lon }: Pick<ResolvedPlace, "placeId" | "lat" | "lon">,
): Point | null => {
  if (!raw) return null;
  const latest = parseCookieJson(raw);
  if (Number(latest?.geonameId) !== placeId) return null;
  const own = { lat: Number(latest.lat), lon: Number(latest.lon) };
  if (
    !Number.isFinite(own.lat) ||
    !Number.isFinite(own.lon) ||
    Math.abs(own.lat) > 90 ||
    Math.abs(own.lon) > 180
  )
    return null;
  return kmBetween(own, { lat, lon }) <= OWN_POINT_KM ? own : null;
};

export const forecastPointOf = async (resolved: ResolvedPlace): Promise<Point> =>
  ownPointFor((await cookies()).get(LATEST_CITY)?.value, resolved) ?? {
    lat: resolved.lat,
    lon: resolved.lon,
  };
