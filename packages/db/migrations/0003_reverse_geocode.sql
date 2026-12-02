CREATE TABLE "reverse_geocode_cache" (
	"provider" text NOT NULL,
	"detail" text NOT NULL,
	"language" text NOT NULL,
	"lat_e4" integer NOT NULL,
	"lon_e4" integer NOT NULL,
	"place" jsonb,
	"fetched_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "reverse_geocode_cache_provider_detail_language_lat_e4_lon_e4_pk" PRIMARY KEY("provider","detail","language","lat_e4","lon_e4")
);
--> statement-breakpoint
CREATE TABLE "reverse_geocode_usage" (
	"user_id" text NOT NULL,
	"period" text NOT NULL,
	"units" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "reverse_geocode_usage_user_id_period_pk" PRIMARY KEY("user_id","period")
);
--> statement-breakpoint
ALTER TABLE "reverse_geocode_usage" ADD CONSTRAINT "reverse_geocode_usage_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;