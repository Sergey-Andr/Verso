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
  firstCityFor,
} from "@/middleware/firstCity/firstCity";

const fetchUserGeolocation = async (req: NextRequest): Promise<void> => {
  if (req.cookies.get(FIRST_CITY)?.value) return;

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

function setGeolocation(
  req: NextRequest,
  data: { lat: number; lon: number; cityEn: string; country: string },
) {
  const { lat, lon, cityEn, country } = data;
  req.cookies.set(FIRST_CITY, JSON.stringify({ lat, lon, cityEn, country }));
}
