import {
  Invite,
  InviteLink,
  InviteLinkPlace,
  InvitePlace,
} from "@/app/(components)/Invite/inviteLink";
import { placePointById } from "@/services/placeLookup";

const resolvePlace = async (
  place: InviteLinkPlace,
  lang: string,
): Promise<InvitePlace | null> => {
  const point = await placePointById(place.geonameId, lang);
  return point ? { ...place, lat: point.lat, lon: point.lon } : null;
};

export const resolveInvite = async (
  link: InviteLink,
  lang: string,
): Promise<Invite | null> => {
  const [sender, other] = await Promise.all([
    resolvePlace(link.sender, lang),
    link.other ? resolvePlace(link.other, lang) : null,
  ]);
  return sender ? { sender, other } : null;
};
