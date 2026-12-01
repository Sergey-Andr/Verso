import { notFound, permanentRedirect } from "next/navigation";
import { cityPagePath } from "@/constants";
import { toLanguage } from "@/constants/i18n";
import { parseCityAddress } from "@/services/cityAddress";
import {
  canonicalNameById,
  resolveCoordinateAddress,
} from "@/services/placeLookup";
import { useTranslation } from "../../../../../../i18n.server";

export default async function CoordinateAddress({ params }) {
  const { city, place, lon } = await params;
  const address = parseCityAddress(city, place, lon);
  if (!address) notFound();

  const { i18n } = await useTranslation();
  const lang = toLanguage(i18n.language);
  const placeId = await resolveCoordinateAddress(
    address.city,
    address.lat,
    address.lon,
    lang,
  );
  if (!placeId) notFound();
  const name = (await canonicalNameById(placeId, lang)) ?? address.city;
  permanentRedirect(cityPagePath({ name, geonameId: placeId }, lang));
}
