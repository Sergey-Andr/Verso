import { ReactNode } from "react";
import { redirect } from "next/navigation";
import { cityPagePath } from "@/constants";
import { isSameCityName } from "@/services/cityAddress";
import { canonicalPlaceName } from "@/services/placeLookup";
import { resolvePlacePage } from "./placePage";

export default async function PlaceAddressLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ city: string; place: string }>;
}) {
  const { city, place } = await params;
  const resolved = await resolvePlacePage(city, place);
  if (resolved) {
    const canonicalName = await canonicalPlaceName(resolved);
    if (canonicalName && !isSameCityName(canonicalName, resolved.city)) {
      redirect(
        cityPagePath(
          { name: canonicalName, geonameId: resolved.placeId },
          resolved.lang,
        ),
      );
    }
  }
  return children;
}
