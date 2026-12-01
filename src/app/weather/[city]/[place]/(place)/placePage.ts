import { cache } from "react";
import { notFound } from "next/navigation";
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
