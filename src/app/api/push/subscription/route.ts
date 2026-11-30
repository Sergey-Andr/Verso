import { db } from "@/db/client";
import {
  deleteSubscriptions,
  parseEndpoint,
  parseSubscriptionInput,
  renewSubscription,
  saveSubscription,
} from "@/services/push/subscriptions";

export const runtime = "nodejs";

const readJson = async (request: Request): Promise<any> => {
  try {
    return await request.json();
  } catch {
    return null;
  }
};

const unavailable = () => new Response("push unavailable", { status: 503 });

export async function PUT(request: Request) {
  if (!db) return unavailable();
  const input = parseSubscriptionInput(await readJson(request));
  if (!input) return new Response("bad request", { status: 400 });
  try {
    await saveSubscription(input);
  } catch (error) {
    console.error("push subscription save failed:", error);
    return unavailable();
  }
  return new Response(null, { status: 204 });
}

export async function PATCH(request: Request) {
  if (!db) return unavailable();
  const body = await readJson(request);
  const oldEndpoint = parseEndpoint(body?.oldEndpoint);
  const endpoint = parseEndpoint(body?.subscription?.endpoint);
  const p256dh = body?.subscription?.keys?.p256dh;
  const auth = body?.subscription?.keys?.auth;
  if (
    !oldEndpoint ||
    !endpoint ||
    typeof p256dh !== "string" ||
    typeof auth !== "string"
  ) {
    return new Response("bad request", { status: 400 });
  }
  try {
    const moved = await renewSubscription(oldEndpoint, {
      endpoint,
      p256dh,
      auth,
    });
    return new Response(null, { status: moved ? 204 : 404 });
  } catch (error) {
    console.error("push subscription renew failed:", error);
    return unavailable();
  }
}

export async function DELETE(request: Request) {
  if (!db) return unavailable();
  const endpoint = parseEndpoint((await readJson(request))?.endpoint);
  if (!endpoint) return new Response("bad request", { status: 400 });
  try {
    await deleteSubscriptions([endpoint]);
  } catch (error) {
    console.error("push subscription delete failed:", error);
    return unavailable();
  }
  return new Response(null, { status: 204 });
}
