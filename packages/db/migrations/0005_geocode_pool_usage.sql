CREATE TABLE "geocode_pool_usage" (
	"pool" text NOT NULL,
	"period" text NOT NULL,
	"units" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "geocode_pool_usage_pool_period_pk" PRIMARY KEY("pool","period")
);
