import { createPrivateKey, createPublicKey, KeyObject } from "node:crypto";

export const fromBase64Url = (value: string): Buffer =>
  Buffer.from(value.replace(/\s+/g, ""), "base64url");

export const toBase64Url = (value: Buffer | Uint8Array): string =>
  Buffer.from(value).toString("base64url");

const pointToJwk = (point: Buffer) => {
  if (point.length !== 65 || point[0] !== 0x04) {
    throw new Error("P-256 public key must be a 65-byte uncompressed point");
  }
  return {
    kty: "EC",
    crv: "P-256",
    x: toBase64Url(point.subarray(1, 33)),
    y: toBase64Url(point.subarray(33, 65)),
  };
};

export const publicKeyFromPoint = (point: Buffer): KeyObject =>
  createPublicKey({ key: pointToJwk(point), format: "jwk" });

export const privateKeyFromParts = (
  privateKey: Buffer,
  publicPoint: Buffer,
): KeyObject => {
  if (privateKey.length !== 32) {
    throw new Error("P-256 private key must be 32 bytes");
  }
  return createPrivateKey({
    key: { ...pointToJwk(publicPoint), d: toBase64Url(privateKey) },
    format: "jwk",
  });
};

export const pointFromPublicKey = (key: KeyObject): Buffer => {
  const jwk = key.export({ format: "jwk" });
  return Buffer.concat([
    Buffer.from([0x04]),
    fromBase64Url(jwk.x ?? ""),
    fromBase64Url(jwk.y ?? ""),
  ]);
};

export type VapidKeys = {
  publicKey: string;
  privateKey: KeyObject;
  subject: string;
};

export const readVapidKeys = (
  env: Record<string, string | undefined> = process.env,
): VapidKeys | null => {
  const publicKey = env.VAPID_PUBLIC_KEY?.trim();
  const privateKey = env.VAPID_PRIVATE_KEY?.trim();
  const subject = env.VAPID_SUBJECT?.trim();
  if (!publicKey || !privateKey || !subject) return null;
  if (!/^(mailto:|https:\/\/)/.test(subject)) return null;
  try {
    return {
      publicKey,
      privateKey: privateKeyFromParts(
        fromBase64Url(privateKey),
        fromBase64Url(publicKey),
      ),
      subject,
    };
  } catch (error) {
    console.error("VAPID keys are malformed:", error);
    return null;
  }
};
