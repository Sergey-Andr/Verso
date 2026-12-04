import { encryptPayload, SubscriptionKeys } from "@/services/push/encrypt";
import { VapidKeys } from "@/services/push/keys";
import { vapidAuthorization } from "@/services/push/vapid";

export type PushTarget = { endpoint: string; keys: SubscriptionKeys };

export type PushMessage = {
  title: string;
  body: string;
  url: string;
  tag: string;
};

export type PushOutcome = "sent" | "gone" | "failed";

export const PUSH_TTL_SECONDS = 60 * 60;

export const sendPush = async (
  target: PushTarget,
  message: PushMessage,
  keys: VapidKeys,
): Promise<PushOutcome> => {
  const body = encryptPayload(
    Buffer.from(JSON.stringify(message)),
    target.keys,
  );
  try {
    const response = await fetch(target.endpoint, {
      method: "POST",
      headers: {
        Authorization: vapidAuthorization(target.endpoint, keys),
        "Content-Encoding": "aes128gcm",
        "Content-Type": "application/octet-stream",
        TTL: String(PUSH_TTL_SECONDS),
        Urgency: "normal",
      },
      body: new Uint8Array(body),
      cache: "no-store",
    });
    if (response.ok) return "sent";
    if (response.status === 404 || response.status === 410) return "gone";
    console.error("push rejected:", response.status, await response.text());
    return "failed";
  } catch (error) {
    console.error("push request failed:", error);
    return "failed";
  }
};
