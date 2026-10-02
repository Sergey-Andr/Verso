import { pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const providerState = pgTable("provider_state", {
  provider: text("provider").primaryKey(),
  blockedUntil: timestamp("blocked_until", { withTimezone: true }).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type ProviderState = typeof providerState.$inferSelect;
