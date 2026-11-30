import { eq, inArray } from "drizzle-orm";
import { db } from "@/db/client";
import { pushSubscriptions, PushSubscriptionRow } from "@/db/schema";
import { isLanguage, Language } from "@/constants/i18n";
import { isValidTimeZone } from "@/services/push/due";
import { coarsenPoint } from "@/utils/coordinates";

export type SubscriptionInput = {
  endpoint: string;
  p256dh: string;
  auth: string;
  cityLabel: string;
  lat: number;
  lon: number;
  hour: number;
  timeZone: string;
  lang: Language;
};

const BASE64URL = /^[A-Za-z0-9_-]+$/;

const coordinate = (value: unknown, limit: number): number | null => {
  const n = Number(value);
  return Number.isFinite(n) && Math.abs(n) <= limit ? n : null;
};

export const parseEndpoint = (value: unknown): string | null => {
  if (typeof value !== "string" || value.length > 2048) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
};

export const parseSubscriptionInput = (body: any): SubscriptionInput | null => {
  const endpoint = parseEndpoint(body?.subscription?.endpoint);
  const p256dh = body?.subscription?.keys?.p256dh;
  const auth = body?.subscription?.keys?.auth;
  const lat = coordinate(body?.lat, 90);
  const lon = coordinate(body?.lon, 180);
  const hour = Number(body?.hour);
  const cityLabel =
    typeof body?.cityLabel === "string"
      ? body.cityLabel.trim().slice(0, 80)
      : "";
  const timeZone = typeof body?.timeZone === "string" ? body.timeZone : "";

  if (!endpoint || lat === null || lon === null || !cityLabel) return null;
  if (typeof p256dh !== "string" || !BASE64URL.test(p256dh)) return null;
  if (typeof auth !== "string" || !BASE64URL.test(auth)) return null;
  if (!Number.isInteger(hour) || hour < 0 || hour > 23) return null;
  if (!timeZone || timeZone.length > 64 || !isValidTimeZone(timeZone))
    return null;
  if (!isLanguage(body?.lang)) return null;

  const point = coarsenPoint({ lat, lon });
  return {
    endpoint,
    p256dh,
    auth,
    cityLabel,
    lat: point.lat,
    lon: point.lon,
    hour,
    timeZone,
    lang: body.lang,
  };
};

export const saveSubscription = async (
  input: SubscriptionInput,
): Promise<void> => {
  if (!db) throw new Error("DATABASE_URL is not set");
  const { endpoint, ...rest } = input;
  await db
    .insert(pushSubscriptions)
    .values({ endpoint, ...rest })
    .onConflictDoUpdate({
      target: pushSubscriptions.endpoint,
      set: { ...rest, updatedAt: new Date() },
    });
};

export const renewSubscription = async (
  oldEndpoint: string,
  next: { endpoint: string; p256dh: string; auth: string },
): Promise<boolean> => {
  if (!db) throw new Error("DATABASE_URL is not set");
  const moved = await db
    .update(pushSubscriptions)
    .set({ ...next, updatedAt: new Date() })
    .where(eq(pushSubscriptions.endpoint, oldEndpoint))
    .returning({ endpoint: pushSubscriptions.endpoint });
  return moved.length > 0;
};

export const findSubscription = async (
  endpoint: string,
): Promise<PushSubscriptionRow | null> => {
  if (!db) return null;
  const [row] = await db
    .select()
    .from(pushSubscriptions)
    .where(eq(pushSubscriptions.endpoint, endpoint))
    .limit(1);
  return row ?? null;
};

export const deleteSubscriptions = async (
  endpoints: string[],
): Promise<void> => {
  if (!db || !endpoints.length) return;
  await db
    .delete(pushSubscriptions)
    .where(inArray(pushSubscriptions.endpoint, endpoints));
};

export const listSubscriptions = async (): Promise<PushSubscriptionRow[]> => {
  if (!db) return [];
  return db.select().from(pushSubscriptions);
};

export const markSent = async (
  endpoints: string[],
  at: Date,
): Promise<void> => {
  if (!db || !endpoints.length) return;
  await db
    .update(pushSubscriptions)
    .set({ lastSentAt: at })
    .where(inArray(pushSubscriptions.endpoint, endpoints));
};
