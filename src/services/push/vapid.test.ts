import { generateKeyPairSync, verify } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import {
  fromBase64Url,
  pointFromPublicKey,
  publicKeyFromPoint,
  readVapidKeys,
  toBase64Url,
} from "@/services/push/keys";
import {
  resetVapidTokens,
  vapidAuthorization,
  VAPID_TOKEN_SECONDS,
} from "@/services/push/vapid";

const RFC8292_TOKEN =
  "eyJ0eXAiOiJKV1QiLCJhbGciOiJFUzI1NiJ9.eyJhdWQiOiJodHRwczovL3" +
  "B1c2guZXhhbXBsZS5uZXQiLCJleHAiOjE0NTM1MjM3NjgsInN1YiI6Im1ha" +
  "Wx0bzpwdXNoQGV4YW1wbGUuY29tIn0.i3CYb7t4xfxCDquptFOepC9GAu_H" +
  "LGkMlMuCGSK2rpiUfnK9ojFwDXb1JrErtmysazNjjvW2L9OkSSHzvoD1oA";
const RFC8292_KEY =
  "BA1Hxzyi1RUM1b5wjxsn7nGxAszw2u61m164i3MrAIxHF6YK5h4SDYic-dR" +
  "uU_RCPCfA5aq9ojSwk5Y2EmClBPs";

const verifyToken = (token: string, publicPoint: string): boolean => {
  const [header, body, signature] = token.split(".");
  return verify(
    "sha256",
    Buffer.from(`${header}.${body}`),
    {
      key: publicKeyFromPoint(fromBase64Url(publicPoint)),
      dsaEncoding: "ieee-p1363",
    },
    fromBase64Url(signature),
  );
};

const decode = (part: string) =>
  JSON.parse(fromBase64Url(part).toString("utf8"));

const makeEnv = () => {
  const { publicKey, privateKey } = generateKeyPairSync("ec", {
    namedCurve: "prime256v1",
  });
  return {
    VAPID_PUBLIC_KEY: toBase64Url(pointFromPublicKey(publicKey)),
    VAPID_PRIVATE_KEY: privateKey.export({ format: "jwk" }).d,
    VAPID_SUBJECT: "mailto:push@example.com",
  };
};

const ENDPOINT = "https://fcm.googleapis.com/fcm/send/abc:def";

describe("VAPID signature", () => {
  beforeEach(() => resetVapidTokens());

  it("verifies the example token of RFC 8292 with the key from its k parameter", () => {
    expect(verifyToken(RFC8292_TOKEN, RFC8292_KEY)).toBe(true);
  });

  it("signs ES256 with the claims RFC 8292 requires", () => {
    const env = makeEnv();
    const keys = readVapidKeys(env)!;
    const now = 1_800_000_000;
    const header = vapidAuthorization(ENDPOINT, keys, now);

    const match = /^vapid t=([^,]+), k=(.+)$/.exec(header);
    expect(match).not.toBeNull();
    const [, token, k] = match!;
    expect(k).toBe(env.VAPID_PUBLIC_KEY);
    expect(verifyToken(token, k)).toBe(true);

    const [head, body, signature] = token.split(".");
    expect(decode(head)).toEqual({ typ: "JWT", alg: "ES256" });
    expect(decode(body)).toEqual({
      aud: "https://fcm.googleapis.com",
      exp: now + VAPID_TOKEN_SECONDS,
      sub: "mailto:push@example.com",
    });
    expect(fromBase64Url(signature)).toHaveLength(64);
    expect(VAPID_TOKEN_SECONDS).toBeLessThanOrEqual(24 * 60 * 60);
  });

  it("reuses a token for an hour and more, then signs a new one before expiry", () => {
    const keys = readVapidKeys(makeEnv())!;
    const now = 1_800_000_000;
    const first = vapidAuthorization(ENDPOINT, keys, now);
    expect(vapidAuthorization(ENDPOINT, keys, now + 3600)).toBe(first);
    expect(
      vapidAuthorization(ENDPOINT, keys, now + VAPID_TOKEN_SECONDS - 60),
    ).not.toBe(first);
  });

  it("binds the token to the origin of each push service", () => {
    const keys = readVapidKeys(makeEnv())!;
    const apple = vapidAuthorization("https://web.push.apple.com/QGx", keys);
    const token = /t=([^,]+)/.exec(apple)![1];
    expect(decode(token.split(".")[1]).aud).toBe("https://web.push.apple.com");
  });

  it("treats missing or malformed settings as switched off", () => {
    const env = makeEnv();
    expect(readVapidKeys({ ...env, VAPID_PRIVATE_KEY: undefined })).toBeNull();
    expect(
      readVapidKeys({ ...env, VAPID_SUBJECT: "push@example.com" }),
    ).toBeNull();
    expect(readVapidKeys({ ...env, VAPID_PRIVATE_KEY: "AAAA" })).toBeNull();
  });
});
