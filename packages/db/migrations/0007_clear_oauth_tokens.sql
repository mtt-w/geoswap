-- GeoSwap only uses Google to sign in and never calls its APIs, so it stops
-- keeping Google's tokens (the auth config nulls them on every write). This
-- clears the ones already stored.
UPDATE "account" SET "access_token" = NULL, "refresh_token" = NULL, "id_token" = NULL, "access_token_expires_at" = NULL, "refresh_token_expires_at" = NULL;
