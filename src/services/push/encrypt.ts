import {
  createCipheriv,
  createECDH,
  createHmac,
  randomBytes,
} from "node:crypto";
import { fromBase64Url } from "@/services/push/keys";

export type SubscriptionKeys = { p256dh: string; auth: string };

const RECORD_SIZE = 4096;
const MAX_PLAINTEXT = 3993;

const hmac = (key: Buffer, data: Buffer): Buffer =>
  createHmac("sha256", key).update(data).digest();

const expand = (prk: Buffer, info: Buffer, length: number): Buffer =>
  hmac(prk, Buffer.concat([info, Buffer.from([0x01])])).subarray(0, length);

export type EncryptOptions = { salt?: Buffer; serverPrivateKey?: Buffer };

export const encryptPayload = (
  plaintext: Buffer,
  keys: SubscriptionKeys,
  { salt = randomBytes(16), serverPrivateKey }: EncryptOptions = {},
): Buffer => {
  if (plaintext.length > MAX_PLAINTEXT) {
    throw new Error("push payload is larger than one record allows");
  }
  const uaPublic = fromBase64Url(keys.p256dh);
  const authSecret = fromBase64Url(keys.auth);

  const ecdh = createECDH("prime256v1");
  if (serverPrivateKey) ecdh.setPrivateKey(serverPrivateKey);
  else ecdh.generateKeys();
  const asPublic = ecdh.getPublicKey();
  const ecdhSecret = ecdh.computeSecret(uaPublic);

  const prkKey = hmac(authSecret, ecdhSecret);
  const keyInfo = Buffer.concat([
    Buffer.from("WebPush: info\0", "ascii"),
    uaPublic,
    asPublic,
  ]);
  const ikm = expand(prkKey, keyInfo, 32);

  const prk = hmac(salt, ikm);
  const cek = expand(
    prk,
    Buffer.from("Content-Encoding: aes128gcm\0", "ascii"),
    16,
  );
  const nonce = expand(
    prk,
    Buffer.from("Content-Encoding: nonce\0", "ascii"),
    12,
  );

  const cipher = createCipheriv("aes-128-gcm", cek, nonce);
  const ciphertext = Buffer.concat([
    cipher.update(Buffer.concat([plaintext, Buffer.from([0x02])])),
    cipher.final(),
    cipher.getAuthTag(),
  ]);

  const recordSize = Buffer.alloc(4);
  recordSize.writeUInt32BE(RECORD_SIZE);

  return Buffer.concat([
    salt,
    recordSize,
    Buffer.from([asPublic.length]),
    asPublic,
    ciphertext,
  ]);
};
