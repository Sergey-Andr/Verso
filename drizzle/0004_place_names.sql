CREATE TABLE "place_names" (
	"geoname_id" integer NOT NULL,
	"locale" text NOT NULL,
	"name" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "place_names_geoname_id_locale_pk" PRIMARY KEY("geoname_id","locale")
);
