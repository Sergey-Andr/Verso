import { describe, expect, it } from "vitest";
import { encryptPayload } from "@/services/push/encrypt";
import { fromBase64Url } from "@/services/push/keys";

const RFC8291 = {
  plaintext: "When I grow up, I want to be a watermelon",
  auth: "BTBZMqHH6r4Tts7J_aSIgg",
  uaPublic:
    "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4",
  asPrivate: "yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw",
  salt: "DGv6ra1nlYgDCS1FRnbzlw",
  body:
    "DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27ml" +
    "mlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPT" +
    "pK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN",
};

describe("web push payload encryption", () => {
  it("reproduces the example message of RFC 8291 byte for byte", () => {
    const body = encryptPayload(
      Buffer.from(RFC8291.plaintext),
      { p256dh: RFC8291.uaPublic, auth: RFC8291.auth },
      {
        salt: fromBase64Url(RFC8291.salt),
        serverPrivateKey: fromBase64Url(RFC8291.asPrivate),
      },
    );
    expect(body.toString("base64url")).toBe(RFC8291.body);
  });

  it("uses a fresh salt and server key for every message", () => {
    const keys = { p256dh: RFC8291.uaPublic, auth: RFC8291.auth };
    const first = encryptPayload(Buffer.from("same"), keys);
    const second = encryptPayload(Buffer.from("same"), keys);
    expect(first.subarray(0, 16).equals(second.subarray(0, 16))).toBe(false);
    expect(first.subarray(21, 86).equals(second.subarray(21, 86))).toBe(false);
  });

  it("refuses a payload that does not fit one record", () => {
    const keys = { p256dh: RFC8291.uaPublic, auth: RFC8291.auth };
    expect(() => encryptPayload(Buffer.alloc(4000), keys)).toThrow();
  });
});
