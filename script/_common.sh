#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
WEB_DIR="$ROOT_DIR/apps/web"
EXTENSION_DIR="$ROOT_DIR/apps/extension"
DB_DIR="$ROOT_DIR/packages/db"

log_step() {
  printf '\n==> %s\n' "$1"
}

require_command() {
  if ! command -v "$1" >/dev/null 2>&1; then
    echo "Missing required command: $1" >&2
    exit 1
  fi
}

# Node is pinned via mise.toml; route npm through mise when available so the
# scripts work in shells where node/npm are not on PATH directly.
run_npm() {
  if command -v mise >/dev/null 2>&1; then
    (cd "$ROOT_DIR" && mise exec -- npm "$@")
  else
    (cd "$ROOT_DIR" && npm "$@")
  fi
}

run_node() {
  if command -v mise >/dev/null 2>&1; then
    (cd "$ROOT_DIR" && mise exec -- node "$@")
  else
    (cd "$ROOT_DIR" && node "$@")
  fi
}

# Copy .env.example to .env in the given directory if .env is missing.
# Never touches .env.submit (store secrets managed by hand).
ensure_env() {
  local dir="$1"
  if [[ -f "$dir/.env.example" && ! -f "$dir/.env" ]]; then
    cp "$dir/.env.example" "$dir/.env"
    log_step "Created ${dir#"$ROOT_DIR"/}/.env from .env.example"
  fi
}

# DB helpers no-op when SKIP_DB=1 (extension-only contributors).

ensure_db() {
  if [[ "${SKIP_DB:-0}" == "1" ]]; then
    return 0
  fi
  log_step "Starting local database (docker compose)"
  # The compose file has a pg healthcheck and creates the geoswap database
  # via POSTGRES_DB, so --wait alone gets us to a ready DB.
  docker compose -f "$DB_DIR/docker-compose.yml" up -d --wait
}

# Local dev reads feature flags from Flagship's local store in
# apps/web/.wrangler/state. It starts empty and every flag fails closed, so
# create the flags in app/lib/featureFlags.server.ts the way the hosted app
# defines them: off by default, on for the local environment. Disabling one
# then turns it off. Flags that already exist are left alone, so local
# changes survive a rerun.
seed_local_flags() {
  if [[ "${SKIP_DB:-0}" == "1" ]]; then
    return 0
  fi
  local app_id existing flag
  app_id="$(sed -n 's/.*"app_id": *"\([^"]*\)".*/\1/p' "$WEB_DIR/wrangler.jsonc")"
  log_step "Seeding local feature flags"
  existing="$(run_npm --workspace @geoswap/web exec -- \
    wrangler flagship flags list "$app_id" --local --json)"
  for flag in web-auth web-location-preview; do
    if ! grep -q "\"key\": \"$flag\"" <<<"$existing"; then
      run_npm --workspace @geoswap/web exec -- \
        wrangler flagship flags create "$app_id" "$flag" --local \
        --default off --rule 'serve=on; when=environment equals local' >/dev/null
      echo "Created $flag (on locally)"
    fi
  done
}

migrate_db() {
  if [[ "${SKIP_DB:-0}" == "1" ]]; then
    return 0
  fi
  # Same guard as CI: only migrate once drizzle-kit has generated a journal.
  if [[ -f "$DB_DIR/migrations/meta/_journal.json" ]]; then
    log_step "Applying database migrations"
    run_npm --workspace @geoswap/db run db:migrate
  else
    log_step "No migrations yet, skipping migrate"
  fi
}
