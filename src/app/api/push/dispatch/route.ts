import { createHash, timingSafeEqual } from "node:crypto";
import { readVapidKeys } from "@/services/push/keys";
import { deliver, dueSubscriptions } from "@/services/push/dispatch";
import {
  deleteSubscriptions,
  listSubscriptions,
  markSent,
} from "@/services/push/subscriptions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const digest = (value: string) => createHash("sha256").update(value).digest();

const authorized = (request: Request, secret: string): boolean => {
  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  return token.length > 0 && timingSafeEqual(digest(token), digest(secret));
};

export async function POST(request: Request) {
  const secret = process.env.PUSH_DISPATCH_SECRET;
  if (!secret) return new Response("dispatch disabled", { status: 503 });
  if (!authorized(request, secret)) {
    return new Response("unauthorized", { status: 401 });
  }

  const keys = readVapidKeys();
  if (!keys) return new Response("push unavailable", { status: 503 });

  const now = new Date();
  let rows;
  try {
    rows = dueSubscriptions(await listSubscriptions(), now);
  } catch (error) {
    console.error("push dispatch read failed:", error);
    return new Response("database unavailable", { status: 503 });
  }

  const deliveries = await deliver(rows, keys, now);
  const sent = deliveries
    .filter((d) => d.outcome === "sent")
    .map((d) => d.endpoint);
  const gone = deliveries
    .filter((d) => d.outcome === "gone")
    .map((d) => d.endpoint);

  try {
    await markSent(sent, now);
    await deleteSubscriptions(gone);
  } catch (error) {
    console.error("push dispatch write failed:", error);
  }

  return Response.json({
    due: rows.length,
    sent: sent.length,
    removed: gone.length,
    failed: deliveries.length - sent.length - gone.length,
  });
}
