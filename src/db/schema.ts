import { index, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import type { WeatherForecastData } from "@/types/forecast";

export const providerState = pgTable("provider_state", {
  provider: text("provider").primaryKey(),
  blockedUntil: timestamp("blocked_until", { withTimezone: true }).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type ProviderState = typeof providerState.$inferSelect;

export const forecastCache = pgTable(
  "forecast_cache",
  {
    coords: text("coords").primaryKey(),
    payload: jsonb("payload").$type<WeatherForecastData>().notNull(),
    fetchedAt: timestamp("fetched_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("forecast_cache_fetched_at_idx").on(table.fetchedAt)],
);

export type ForecastCache = typeof forecastCache.$inferSelect;
