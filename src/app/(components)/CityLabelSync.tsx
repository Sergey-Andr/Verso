"use client";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { getCookie, safeJsonParse, setCookie } from "@/utils/store";
import { subscription } from "@/services/subscription";
import { FIRST_CITY, LATEST_CITY } from "@/constants";
import { CITY_LABEL } from "@/app/(pages)/Home/constants/shared";
import { toLanguage } from "@/constants/i18n";
import { forgetMachineNamesInBrowser } from "@/services/machineNames";
import { localizePlace } from "@/services/placeNames";
import { readGeonameId } from "@/app/(components)/MyCities/utils/sameCity";
import { coarsenPoint } from "@/utils/coordinates";

type Geo = {
  geonameId?: number;
  lat: number;
  lon: number;
  cityEn?: string;
  cityLabel?: string;
  country: string;
  labelLang?: string;
};

const labelOf = (geo: Geo | null) => (geo?.cityLabel || geo?.cityEn || "").trim();

export default function CityLabelSync({
  geo,
  hasLatest,
}: {
  geo: Geo;
  hasLatest: boolean;
}) {
  const { i18n } = useTranslation();

  useEffect(() => {
    forgetMachineNamesInBrowser();

    const key = hasLatest ? LATEST_CITY : FIRST_CITY;
    const stored = safeJsonParse<Geo>(getCookie(key)) ?? geo;
    const shown = labelOf(geo);
    const label = labelOf(stored);
    const lang = toLanguage(i18n.language);
    const ac = new AbortController();

    const apply = (next: Geo) => {
      setCookie(key, JSON.stringify(coarsenPoint(next)));
      const nextLabel = labelOf(next);
      if (nextLabel && nextLabel !== shown)
        subscription({ key: CITY_LABEL, value: nextLabel });
    };

    if (stored.labelLang === lang) {
      if (label && label !== shown) subscription({ key: CITY_LABEL, value: label });
      return;
    }

    (async () => {
      try {
        const found = await localizePlace(
          {
            id: readGeonameId(stored.geonameId),
            label,
            lat: +stored.lat,
            lon: +stored.lon,
            labelLang: stored.labelLang,
          },
          lang,
          ac.signal,
        );
        if (ac.signal.aborted) return;
        apply(
          found
            ? { ...stored, geonameId: found.id, cityLabel: found.name, labelLang: lang }
            : { ...stored, labelLang: lang },
        );
      } catch (e: any) {
        if (e?.name !== "AbortError") console.error("city name lookup failed:", e);
      }
    })();

    return () => ac.abort();
  }, [geo, i18n.language, hasLatest]);

  return null;
}
