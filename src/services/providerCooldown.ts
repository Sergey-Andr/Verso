import { eq, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { providerState } from "@/db/schema";

const PROVIDER = "open-meteo";
const COOLDOWN_MS = 15 * 60 * 1000;
const COOLDOWN_MAX_MS = 60 * 60 * 1000;
const READ_INTERVAL_MS = 5000;

let localBlockedUntil = 0;
let lastReadAt = 0;

const cooldownFrom = (retryAfter?: string | null): number => {
  const seconds = Number(retryAfter);
  return Number.isFinite(seconds) && seconds > 0
    ? Math.min(seconds * 1000, COOLDOWN_MAX_MS)
    : COOLDOWN_MS;
};

export const isProviderBlocked = async (): Promise<boolean> => {
  if (Date.now() < localBlockedUntil) return true;
  if (!db) return false;
  if (Date.now() - lastReadAt < READ_INTERVAL_MS) return false;

  lastReadAt = Date.now();
  try {
    const [row] = await db
      .select({ blockedUntil: providerState.blockedUntil })
      .from(providerState)
      .where(eq(providerState.provider, PROVIDER))
      .limit(1);
    if (!row) return false;
    localBlockedUntil = Math.max(localBlockedUntil, row.blockedUntil.getTime());
    return Date.now() < localBlockedUntil;
  } catch (error) {
    console.error("provider cooldown read failed:", error);
    return false;
  }
};

export const blockProvider = async (
  retryAfter?: string | null,
): Promise<void> => {
  const until = Date.now() + cooldownFrom(retryAfter);
  localBlockedUntil = Math.max(localBlockedUntil, until);
  if (!db) return;

  try {
    await db
      .insert(providerState)
      .values({ provider: PROVIDER, blockedUntil: new Date(until) })
      .onConflictDoUpdate({
        target: providerState.provider,
        set: {
          blockedUntil: sql`greatest(${providerState.blockedUntil}, excluded.blocked_until)`,
          updatedAt: new Date(),
        },
      });
  } catch (error) {
    console.error("provider cooldown write failed:", error);
  }
};

export const resetProviderCooldown = (): void => {
  localBlockedUntil = 0;
  lastReadAt = 0;
};
