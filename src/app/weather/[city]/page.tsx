import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cityPagePath } from "@/constants";
import { toLanguage } from "@/constants/i18n";
import { parseCityName } from "@/services/cityAddress";
import { resolveNameAddress } from "@/services/placeLookup";
import { useTranslation } from "../../../../i18n.server";

export default async function NameAddress({ params }) {
  const { city } = await params;
  const name = parseCityName(city);
  if (!name) notFound();

  const { i18n } = await useTranslation();
  const lang = toLanguage(i18n.language);
  const request = await headers();
  const placeId = await resolveNameAddress(name, lang, {
    forwardedFor: request.get("x-forwarded-for"),
    acceptLanguage: request.get("accept-language"),
  });
  if (!placeId) notFound();
  redirect(cityPagePath({ name, geonameId: placeId }, lang));
}
