import { readVapidKeys } from "@/services/push/keys";
import { deliver } from "@/services/push/dispatch";
import {
  deleteSubscriptions,
  findSubscription,
  parseEndpoint,
} from "@/services/push/subscriptions";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const keys = readVapidKeys();
  if (!keys) return new Response("push unavailable", { status: 503 });

  let body: any = null;
  try {
    body = await request.json();
  } catch {}
  const endpoint = parseEndpoint(body?.endpoint);
  if (!endpoint) return new Response("bad request", { status: 400 });

  const row = await findSubscription(endpoint).catch(() => null);
  if (!row) return new Response("not subscribed", { status: 404 });

  const [delivery] = await deliver([row], keys, new Date());
  if (delivery.outcome === "gone") {
    await deleteSubscriptions([endpoint]).catch(() => undefined);
    return new Response("subscription gone", { status: 410 });
  }
  if (delivery.outcome !== "sent") {
    return new Response(delivery.outcome, { status: 502 });
  }
  return new Response(null, { status: 204 });
}
