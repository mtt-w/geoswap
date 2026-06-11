#!/usr/bin/env bash
set -euo pipefail

pids=()

cleanup() {
  if ((${#pids[@]} > 0)); then
    kill "${pids[@]}" 2>/dev/null || true
  fi
}

trap cleanup EXIT INT TERM

npm run dev:extension &
pids+=("$!")

npm run dev:web &
pids+=("$!")

set +e
wait -n "${pids[@]}"
status=$?
set -e

cleanup
exit "$status"
