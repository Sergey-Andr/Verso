import { sign } from "node:crypto";
import { toBase64Url, VapidKeys } from "@/services/push/keys";

export const VAPID_TOKEN_SECONDS = 12 * 60 * 60;
export const VAPID_REFRESH_MARGIN_SECONDS = 60 * 60;

const json64 = (value: object): string =>
  toBase64Url(Buffer.from(JSON.stringify(value)));

export const signVapidToken = (
  audience: string,
  keys: VapidKeys,
  expiresAt: number,
): string => {
  const unsigned = `${json64({ typ: "JWT", alg: "ES256" })}.${json64({
    aud: audience,
    exp: expiresAt,
    sub: keys.subject,
  })}`;
  const signature = sign("sha256", Buffer.from(unsigned), {
    key: keys.privateKey,
    dsaEncoding: "ieee-p1363",
  });
  return `${unsigned}.${toBase64Url(signature)}`;
};

type CachedToken = { token: string; expiresAt: number };

const tokens = new Map<string, CachedToken>();

export const vapidAuthorization = (
  endpoint: string,
  keys: VapidKeys,
  nowSeconds = Math.floor(Date.now() / 1000),
): string => {
  const audience = new URL(endpoint).origin;
  const cacheKey = `${keys.publicKey}|${audience}`;
  let cached = tokens.get(cacheKey);
  if (!cached || cached.expiresAt - nowSeconds < VAPID_REFRESH_MARGIN_SECONDS) {
    const expiresAt = nowSeconds + VAPID_TOKEN_SECONDS;
    cached = { token: signVapidToken(audience, keys, expiresAt), expiresAt };
    tokens.set(cacheKey, cached);
  }
  return `vapid t=${cached.token}, k=${keys.publicKey}`;
};

export const resetVapidTokens = (): void => tokens.clear();
