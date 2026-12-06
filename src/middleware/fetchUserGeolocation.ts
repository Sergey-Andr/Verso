import { CITIES } from "@/constants/apiRequests";
import { FIRST_CITY } from "@/constants";
import { NextRequest } from "next/server";
import { useTranslation } from "@/../i18n.server";
import { countryName } from "@/constants/countries";
import { clientIp } from "@/middleware/firstCity/ipAddress";
import { loadIpCityTable } from "@/middleware/firstCity/ipCityTable";
import {
  DEV_IP,
  FALLBACK_FIRST_CITY,
  FirstCity,
  firstCityFor,
  firstCityPlaceId,
} from "@/middleware/firstCity/firstCity";
import { loadIndex } from "@/app/api/cities/search/nameIndex";
import { readGeonameId } from "@/app/(components)/MyCities/utils/sameCity";

const storedFirstCity = (raw: string | undefined): FirstCity | null => {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw);
    const lat = Number(value?.lat);
    const lon = Number(value?.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
    if (typeof value?.cityEn !== "string" || !value.cityEn) return null;
    return {
      lat,
      lon,
      cityEn: value.cityEn,
      country: typeof value?.country === "string" ? value.country : "",
      geonameId: readGeonameId(value?.geonameId),
    };
  } catch {
    return null;
  }
};

const fetchUserGeolocation = async (req: NextRequest): Promise<void> => {
  const raw = req.cookies.get(FIRST_CITY)?.value;
  const stored = storedFirstCity(raw);
  if (stored?.geonameId) return;
  if (stored) {
    setGeolocation(req, stored);
    return;
  }
  if (raw) return;

  const ip =
    process.env.NODE_ENV !== "production"
      ? DEV_IP
      : clientIp(req.headers.get("x-forwarded-for"));
  const found = firstCityFor(loadIpCityTable(), ip);

  if (!found) {
    console.warn(
      JSON.stringify({
        severity: "WARNING",
        type: "FirstCityFallback",
        hasIp: Boolean(ip),
        fallback: CITIES[0].id,
      }),
    );
    setGeolocation(req, FALLBACK_FIRST_CITY);
    return;
  }

  const { i18n } = await useTranslation();
  setGeolocation(req, {
    ...found,
    country: await countryName(found.country, i18n.language),
  });
};

export default fetchUserGeolocation;

function setGeolocation(req: NextRequest, data: FirstCity) {
  const { lat, lon, cityEn, country } = data;
  const geonameId = firstCityPlaceId(loadIndex(), data);
  req.cookies.set(
    FIRST_CITY,
    JSON.stringify({ lat, lon, cityEn, country, geonameId }),
  );
}
