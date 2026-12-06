import {
  doublePrecision,
  integer,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export const providerState = pgTable("provider_state", {
  provider: text("provider").primaryKey(),
  blockedUntil: timestamp("blocked_until", { withTimezone: true }).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type ProviderState = typeof providerState.$inferSelect;

export const pushSubscriptions = pgTable("push_subscriptions", {
  endpoint: text("endpoint").primaryKey(),
  p256dh: text("p256dh").notNull(),
  auth: text("auth").notNull(),
  cityLabel: text("city_label").notNull(),
  lat: doublePrecision("lat").notNull(),
  lon: doublePrecision("lon").notNull(),
  hour: smallint("hour").notNull(),
  timeZone: text("time_zone").notNull(),
  lang: text("lang").notNull(),
  lastSentAt: timestamp("last_sent_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type PushSubscriptionRow = typeof pushSubscriptions.$inferSelect;

export const placeNames = pgTable(
  "place_names",
  {
    geonameId: integer("geoname_id").notNull(),
    locale: text("locale").notNull(),
    name: text("name"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.geonameId, table.locale] })],
);

export type PlaceNameRow = typeof placeNames.$inferSelect;
