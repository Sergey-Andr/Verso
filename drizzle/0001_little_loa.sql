CREATE TABLE "forecast_cache" (
	"coords" text PRIMARY KEY NOT NULL,
	"payload" jsonb NOT NULL,
	"fetched_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "forecast_cache_fetched_at_idx" ON "forecast_cache" USING btree ("fetched_at");