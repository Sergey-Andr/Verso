import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import type { NeonHttpDatabase } from "drizzle-orm/neon-http";
import * as schema from "@/db/schema";

export type Database = NeonHttpDatabase<typeof schema>;

const connectionString = process.env.DATABASE_URL;

export const db: Database | null = connectionString
  ? drizzle(neon(connectionString), { schema })
  : null;

export const requireDb = (): Database => {
  if (!db) throw new Error("DATABASE_URL is not set");
  return db;
};
