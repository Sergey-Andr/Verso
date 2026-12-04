import { StoredCity } from "@/app/(components)/MyCities/types";
import { sameCity } from "@/app/(components)/MyCities/utils/sameCity";
import { Invite, toStoredCity } from "@/app/(components)/Invite/inviteLink";

export type OwnSides = {
  options: StoredCity[];
  fallback: { city: StoredCity; caption: string } | null;
};

export const pickOwnSides = (
  invite: Invite,
  own: StoredCity | null,
  saved: StoredCity[],
): OwnSides => {
  const sender = toStoredCity(invite.sender);
  const options: StoredCity[] = [];

  for (const city of own ? [own, ...saved] : saved) {
    if (sameCity(city, sender)) continue;
    if (options.some((entry) => sameCity(entry, city))) continue;
    options.push(city);
  }

  const other = invite.other ? toStoredCity(invite.other) : null;
  const fallback =
    options.length === 0 && other && !sameCity(other, sender)
      ? {
          city: invite.other?.category
            ? { ...other, role: { category: invite.other.category } }
            : other,
          caption: invite.other?.caption ?? "",
        }
      : null;

  return { options, fallback };
};
