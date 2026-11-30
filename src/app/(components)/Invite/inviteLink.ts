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

export const INVITE_COORDINATE_DIGITS = 2;

export type InvitePlace = {
  cityLabel: string;
  lat: number;
  lon: number;
  geonameId?: number;
  caption?: string;
  category?: RoleCategory;
};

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

const scale = 10 ** INVITE_COORDINATE_DIGITS;

export const roundCoordinate = (value: number): number =>
  Math.round(value * scale) / scale;

const coordinate = (value: unknown, limit: number): number | null => {
  if (typeof value !== "string" && typeof value !== "number") return null;
  if (typeof value === "string" && !/^-?\d{1,3}(\.\d+)?$/.test(value.trim()))
    return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || Math.abs(parsed) > limit) return null;
  return roundCoordinate(parsed);
};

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

const readPlace = (params: RawParams, index: 1 | 2): InvitePlace | null => {
  const cityLabel = cleanText(read(params, `city${index}`), CITY_MAX_LENGTH);
  const lat = coordinate(read(params, `lat${index}`), 90);
  const lon = coordinate(read(params, `lon${index}`), 180);
  if (!cityLabel || lat === null || lon === null) return null;

  const place: InvitePlace = { cityLabel, lat, lon };
  const geonameId = readGeonameId(read(params, `id${index}`));
  if (geonameId) place.geonameId = geonameId;
  const caption = cleanText(read(params, `cap${index}`), CAPTION_MAX_LENGTH);
  if (caption) place.caption = caption;
  const role = category(read(params, `cat${index}`));
  if (role) place.category = role;
  return place;
};

export const parseInvite = (params: RawParams): Invite | null => {
  const sender = readPlace(params, 1);
  if (!sender) return null;
  return { sender, other: readPlace(params, 2) };
};

const placeFrom = (
  city: Pick<StoredCity, "cityLabel" | "lat" | "lon" | "geonameId" | "role">,
  caption?: string,
): InvitePlace | null => {
  const cityLabel = cleanText(city.cityLabel, CITY_MAX_LENGTH);
  if (!cityLabel || !Number.isFinite(city.lat) || !Number.isFinite(city.lon))
    return null;

  const place: InvitePlace = {
    cityLabel,
    lat: roundCoordinate(city.lat),
    lon: roundCoordinate(city.lon),
  };
  const geonameId = readGeonameId(city.geonameId);
  if (geonameId) place.geonameId = geonameId;
  const clean = cleanText(caption, CAPTION_MAX_LENGTH);
  if (clean) place.caption = clean;
  if (city.role) place.category = city.role.category;
  return place;
};

const placeParams = (
  query: URLSearchParams,
  index: 1 | 2,
  place: InvitePlace,
  withRole: boolean,
) => {
  query.set(`city${index}`, place.cityLabel);
  query.set(`lat${index}`, place.lat.toFixed(INVITE_COORDINATE_DIGITS));
  query.set(`lon${index}`, place.lon.toFixed(INVITE_COORDINATE_DIGITS));
  if (place.geonameId) query.set(`id${index}`, String(place.geonameId));
  if (!withRole) return;
  if (place.caption) query.set(`cap${index}`, place.caption);
  if (place.category) query.set(`cat${index}`, place.category);
};

export const inviteQuery = (invite: Invite): URLSearchParams => {
  const query = new URLSearchParams();
  placeParams(query, 1, invite.sender, false);
  if (invite.other) placeParams(query, 2, invite.other, true);
  return query;
};

export const invitePath = (invite: Invite, lang: Language): string =>
  `/${lang}/${INVITE_PATH}?${inviteQuery(invite).toString()}`;

export const buildInvite = (
  sender: StoredCity,
  other: StoredCity | null,
  otherCaption?: string,
): Invite | null => {
  const from = placeFrom({
    cityLabel: sender.cityLabel,
    lat: sender.lat,
    lon: sender.lon,
    geonameId: sender.geonameId,
  });
  if (!from) return null;
  return { sender: from, other: other ? placeFrom(other, otherCaption) : null };
};

export const invitePreviewPath = (
  invite: Invite,
  lang: Language,
): string | null => {
  if (!invite.other) return null;
  const query = inviteQuery(invite);
  query.set("lang", lang);
  return `/api/compare?${query.toString()}`;
};

export const toStoredCity = (place: InvitePlace): StoredCity => {
  const city: StoredCity = {
    cityLabel: place.cityLabel,
    lat: place.lat,
    lon: place.lon,
  };
  if (place.geonameId) city.geonameId = place.geonameId;
  return city;
};
