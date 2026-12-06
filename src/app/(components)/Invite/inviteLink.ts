import { Language } from "@/constants/i18n";
import {
  ROLE_CATEGORIES,
  RoleCategory,
  StoredCity,
} from "@/app/(components)/MyCities/types";
import { readGeonameId } from "@/app/(components)/MyCities/utils/sameCity";
import {
  CAPTION_MAX_LENGTH,
  CITY_MAX_LENGTH,
} from "@/app/(components)/Compare/utils/compareText";

export const INVITE_PATH = "invite";

export type InviteLinkPlace = {
  cityLabel: string;
  geonameId: number;
  caption?: string;
  category?: RoleCategory;
};

export type InviteLink = {
  sender: InviteLinkPlace;
  other: InviteLinkPlace | null;
};

export type InvitePlace = InviteLinkPlace & { lat: number; lon: number };

export type Invite = {
  sender: InvitePlace;
  other: InvitePlace | null;
};

type RawParams =
  | URLSearchParams
  | Record<string, string | string[] | undefined>;

const INVISIBLE =
  /[\u0000-\u001F\u007F-\u009F­؜᠎​-‏‪-‮⁠-⁯﻿￹-￻]/g;

export const cleanText = (value: unknown, max: number): string =>
  typeof value === "string"
    ? value.replace(INVISIBLE, "").replace(/\s+/g, " ").trim().slice(0, max)
    : "";

const category = (value: unknown): RoleCategory | undefined =>
  typeof value === "string" &&
  (ROLE_CATEGORIES as readonly string[]).includes(value)
    ? (value as RoleCategory)
    : undefined;

const read = (params: RawParams, key: string): string | undefined => {
  if (params instanceof URLSearchParams) return params.get(key) ?? undefined;
  const value = params[key];
  return Array.isArray(value) ? value[0] : value;
};

const readPlace = (
  params: RawParams,
  index: 1 | 2,
): InviteLinkPlace | null => {
  const cityLabel = cleanText(read(params, `city${index}`), CITY_MAX_LENGTH);
  const geonameId = readGeonameId(read(params, `id${index}`));
  if (!cityLabel || !geonameId) return null;

  const place: InviteLinkPlace = { cityLabel, geonameId };
  const caption = cleanText(read(params, `cap${index}`), CAPTION_MAX_LENGTH);
  if (caption) place.caption = caption;
  const role = category(read(params, `cat${index}`));
  if (role) place.category = role;
  return place;
};

export const parseInvite = (params: RawParams): InviteLink | null => {
  const sender = readPlace(params, 1);
  if (!sender) return null;
  return { sender, other: readPlace(params, 2) };
};

const placeFrom = (
  city: Pick<StoredCity, "cityLabel" | "geonameId" | "role">,
  caption?: string,
): InviteLinkPlace | null => {
  const cityLabel = cleanText(city.cityLabel, CITY_MAX_LENGTH);
  const geonameId = readGeonameId(city.geonameId);
  if (!cityLabel || !geonameId) return null;

  const place: InviteLinkPlace = { cityLabel, geonameId };
  const clean = cleanText(caption, CAPTION_MAX_LENGTH);
  if (clean) place.caption = clean;
  if (city.role) place.category = city.role.category;
  return place;
};

const placeParams = (
  query: URLSearchParams,
  index: 1 | 2,
  place: InviteLinkPlace,
  withRole: boolean,
) => {
  query.set(`city${index}`, place.cityLabel);
  query.set(`id${index}`, String(place.geonameId));
  if (!withRole) return;
  if (place.caption) query.set(`cap${index}`, place.caption);
  if (place.category) query.set(`cat${index}`, place.category);
};

export const inviteQuery = (invite: InviteLink): URLSearchParams => {
  const query = new URLSearchParams();
  placeParams(query, 1, invite.sender, false);
  if (invite.other) placeParams(query, 2, invite.other, true);
  return query;
};

export const invitePath = (invite: InviteLink, lang: Language): string =>
  `/${lang}/${INVITE_PATH}?${inviteQuery(invite).toString()}`;

export const buildInvite = (
  sender: StoredCity,
  other: StoredCity | null,
  otherCaption?: string,
): InviteLink | null => {
  const from = placeFrom({
    cityLabel: sender.cityLabel,
    geonameId: sender.geonameId,
  });
  if (!from) return null;
  if (!other) return { sender: from, other: null };
  const to = placeFrom(other, otherCaption);
  return to ? { sender: from, other: to } : null;
};

export const invitePreviewPath = (
  invite: InviteLink,
  lang: Language,
): string | null => {
  if (!invite.other) return null;
  const query = inviteQuery(invite);
  query.set("lang", lang);
  return `/api/compare?${query.toString()}`;
};

export const toStoredCity = (place: InvitePlace): StoredCity => {
  return {
    cityLabel: place.cityLabel,
    lat: place.lat,
    lon: place.lon,
    geonameId: place.geonameId,
  };
};
