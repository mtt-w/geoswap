#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
WEB_DIR="$ROOT_DIR/apps/web"
EXTENSION_DIR="$ROOT_DIR/apps/extension"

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
