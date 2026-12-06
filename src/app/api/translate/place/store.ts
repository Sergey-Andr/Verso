import { and, eq, inArray } from "drizzle-orm";
import type { Database } from "@/db/client";
import { placeNames } from "@/db/schema";
import type { Locale } from "./types";

export type NameStore = {
  read: (locale: Locale, ids: number[]) => Promise<Map<number, string | null>>;
  write: (locale: Locale, rows: [number, string | null][]) => Promise<void>;
};

export const MEMORY_LIMIT = 20_000;

export class MemoryCache<K, V> {
  private map = new Map<K, V>();
  private limit: number;

  constructor(limit = MEMORY_LIMIT) {
    this.limit = limit;
  }

  get(key: K): V | undefined {
    return this.map.get(key);
  }

  has(key: K): boolean {
    return this.map.has(key);
  }

  set(key: K, value: V) {
    if (this.map.has(key)) this.map.delete(key);
    this.map.set(key, value);
    if (this.map.size > this.limit) this.map.delete(this.map.keys().next().value as K);
  }
}

const reportDbError = (action: string, e: any) =>
  process.stderr.write(
    `${JSON.stringify({ severity: "ERROR", where: "translate/place/store", action, message: e?.message })}\n`,
  );

export const nameStore = (db: Database | null, memory = new MemoryCache<string, string | null>()): NameStore => {
  const key = (locale: Locale, id: number) => `${locale}:${id}`;
  return {
    async read(locale, ids) {
      const found = new Map<number, string | null>();
      const missing: number[] = [];
      for (const id of new Set(ids)) {
        const k = key(locale, id);
        if (memory.has(k)) found.set(id, memory.get(k) as string | null);
        else missing.push(id);
      }
      if (!missing.length || !db) return found;
      let rows: { id: number; name: string | null }[] = [];
      try {
        rows = await db
          .select({ id: placeNames.geonameId, name: placeNames.name })
          .from(placeNames)
          .where(and(eq(placeNames.locale, locale), inArray(placeNames.geonameId, missing)));
      } catch (e: any) {
        reportDbError("read", e);
      }
      for (const row of rows) {
        memory.set(key(locale, row.id), row.name);
        found.set(row.id, row.name);
      }
      return found;
    },
    async write(locale, rows) {
      if (!rows.length) return;
      for (const [id, name] of rows) memory.set(key(locale, id), name);
      if (!db) return;
      try {
        await db
          .insert(placeNames)
          .values(rows.map(([geonameId, name]) => ({ geonameId, locale, name })))
          .onConflictDoNothing();
      } catch (e: any) {
        reportDbError("write", e);
      }
    },
  };
};
