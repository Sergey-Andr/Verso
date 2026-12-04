import { db } from "@/db/client";
import { readVapidKeys } from "@/services/push/keys";

export const runtime = "nodejs";

export async function GET() {
  const keys = readVapidKeys();
  if (!keys || !db) {
    return Response.json({ enabled: false }, { status: 503 });
  }
  return Response.json(
    { enabled: true, publicKey: keys.publicKey },
    { headers: { "Cache-Control": "no-store" } },
  );
}
