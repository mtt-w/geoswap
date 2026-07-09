# Adopt hermes-billing-poc design patterns in geoswap

## Context

The user likes the directory structure and setup of `~/dev/hermes-billing-poc-main` — specifically the workspace-level layout (`packages/db`, `packages/frontend`, etc. with `seeds/` at the root) and its dev-workflow setup. After comparing both repos: geoswap already exceeds hermes on tooling (ESLint, Prettier, Vitest, CI — hermes has none), and geoswap's `apps/` vs `packages/` split is the same monorepo pattern as hermes's flat `packages/*`, just with deployables separated from libraries (`@geoswap/core` already plays the role of hermes's `packages/shared`). So we keep `apps/{extension,web}` + `packages/{core,ui}` and adopt hermes's substance:

1. **`packages/db`** — hermes isolates DB concerns; geoswap buries schema, migrations, drizzle config, and docker-compose inside `apps/web/`. Extract now while it's cheap (schema.ts is an empty barrel, zero migrations, exactly one importer).
2. **Root `seeds/`** — hermes keeps seed data at the root, wired into setup scripts. Establish the location + convention now.
3. **`script/` dev-workflow layer** ("scripts-to-rule-them-all": bootstrap/setup/server/test/update) — geoswap's `scripts/` dir is empty; no one-command fresh-clone setup exists.
4. **`docs/` directory + richer README** — hermes has `docs/models/*.md` and a thorough getting-started/troubleshooting README.

**Not adopting** (user decisions): pnpm switch (staying npm workspaces); in-app feature-folder restructuring (was a misunderstanding — app internals stay as they are).

## Phase 1 — Extract `packages/db` + root `seeds/`

### New workspace `packages/db` (`@geoswap/db`), mirroring `packages/core`'s source-only pattern

```
packages/db/
  package.json        # exports { "./schema": "./src/schema.ts" } — raw TS, no build (like core/ui)
  tsconfig.json       # copy packages/core/tsconfig.json verbatim
  src/schema.ts       # moved from apps/web/database/schema.ts (empty barrel today)
  drizzle.config.ts   # moved from apps/web; schema: './src/schema.ts', out: './migrations'
  docker-compose.yml  # moved from apps/web (update header comment's "from apps/web" instruction)
  migrations/         # future drizzle-kit output
  .env.example        # DATABASE_URL only (drizzle-kit CLI reads it via dotenv; CI env var wins since dotenv never overrides)
```

- `package.json`: private, `"type": "module"`, version 0.0.1. Deps: `drizzle-orm` (^0.45.2, aligned with web). DevDeps: `drizzle-kit`, `dotenv`. Scripts: `db:up`/`db:down` (`docker compose up -d --wait` / `down`), `db:generate`, `db:migrate`, `db:studio` (drizzle-kit), `typecheck` (`tsc --noEmit`).
- Root `package.json` gains delegating scripts (hermes pattern — root delegates db ops): `db:up`, `db:down`, `db:generate`, `db:migrate`, `db:studio` → `npm --workspace @geoswap/db run …`.

### apps/web changes (all verified — one importer, no migrations yet)

- `app/lib/db.server.ts`: `import * as schema from '@database/schema'` → `from '@geoswap/db/schema'`. Add `"@geoswap/db": "0.0.1"` to web dependencies.
- Delete `apps/web/database/`, `apps/web/drizzle.config.ts`, `apps/web/docker-compose.yml`; remove `db:*` scripts from `apps/web/package.json`.
- Remove the `@database` alias from all three: `apps/web/tsconfig.json` (paths), `apps/web/vite.config.ts`, `apps/web/vitest.config.ts`.
- `apps/web/.env.example` keeps `DATABASE_URL` (the worker runtime needs it via the Cloudflare vite plugin / wrangler secret) — note the intentional duplication with `packages/db/.env`.

### Repo config

- `eslint.config.mjs`: add `./packages/db/tsconfig.json` to the `parserOptions.project` array (line ~48).
- `.github/workflows/deploy-web.yml` migration step: journal check → `packages/db/migrations/meta/_journal.json`; command → `npm --workspace @geoswap/db run db:migrate`. Path filters already cover `packages/**` — no change.
- Root `typecheck`/`test` use `--workspaces --if-present` — `packages/db` joins automatically.

### Root `seeds/`

- Create `seeds/README.md` documenting the hermes convention: seed data files (CSV/JSON) live here; seed runner scripts will live in `packages/db/scripts/` and get wired into `script/setup` once auth/billing tables exist. No seed data yet — this establishes the location.

## Phase 2 — `script/` layer

Create `script/` at repo root (hermes uses singular `script/`; remove the empty `scripts/` dir). All files bash with `set -euo pipefail`, executable. Style reference: `~/dev/hermes-billing-poc-main/script/_common.sh`.

- **`script/_common.sh`** (sourced helpers):
  - `ROOT_DIR`, plus dir vars for web, extension, db package
  - `log_step`, `require_command` — copy from hermes
  - `run_npm()` — `mise exec -- npm "$@"` when mise exists, plain `npm` otherwise (replaces hermes's `run_pnpm`)
  - `ensure_env <dir>` — copy `.env.example → .env` if missing; called for `apps/web`, `apps/extension`, `packages/db`. Never touch `.env.submit` (store secrets).
  - `ensure_db()` — `docker compose -f "$ROOT_DIR/packages/db/docker-compose.yml" up -d --wait` (compose file has a pg healthcheck; DB `geoswap` created via `POSTGRES_DB` — no psql dance needed)
  - `migrate_db()` — run `run_npm --workspace @geoswap/db run db:migrate` only if `packages/db/migrations/meta/_journal.json` exists (mirrors the CI guard)
  - All DB helpers no-op when `SKIP_DB=1`
- **`script/bootstrap`** — if mise exists run `mise install` (pins node 22.22.2), else `require_command node`; `run_npm install` (root `postinstall` already runs `wxt prepare` — note dependency in a comment); `ensure_env` for all three dirs.
- **`script/setup`** — first-time setup: `--skip-db` flag (extension-only contributors); `require_command docker` unless skipped; bootstrap → `ensure_db` → `migrate_db`. Placeholder comment where seed runners slot in later (hermes: setup ends with seeding from `seeds/`).
- **`script/update`** — after pull/branch switch: bootstrap → `ensure_db` → `migrate_db`, honoring `--skip-db`.
- **`script/server [web|extension|extension:firefox]`** — default `web`: run `script/update` (with `--skip-db` for extension targets), then `run_npm run dev:web` / `dev:extension` / `dev:extension:firefox`.
- **`script/test`** — mirrors CI order, must pass without Docker: `script/bootstrap` → `run_npm run typecheck` → `run_npm test` → `run_npm run lint` → `run_npm run format:check`.

## Phase 3 — `docs/` + README + AGENTS.md

- **`docs/architecture.md`** (fresh): workspace map (apps/{extension,web}, packages/{core,ui,db}, seeds/), tech stack per app, data flow (parseUniversal → extension storage / web), deploy pipeline, env handling (.env files vs wrangler secrets, the deliberate DATABASE_URL duplication), the `script/` layer.
- **`docs/format-taxonomy.md`**: move from `packages/core/src/parseUniversal/format-taxonomy.md` (verified: only README.md references it — update that link).
- **`docs/dev-workflow.md`** (fresh): what each `script/*` does, DB workflow (compose → drizzle generate/migrate/studio via root `db:*` scripts), seeds convention, troubleshooting (Docker not running, ports 5432/4444 busy, mise/node missing, `wxt prepare` after clean checkout, `db.localtest.me` resolution).
- **README.md** restructure toward hermes's skeleton: what GeoSwap is → workspace structure (incl. packages/db, seeds/) → tech stack → standard scripts table (`script/*` + underlying npm scripts) → getting started (prereqs: mise + Docker; **one-command `./script/setup`**; manual fallback; `./script/server web|extension`) → database workflow → troubleshooting (link docs/dev-workflow.md) → coordinate parsing (link moved taxonomy) → deployment (keep) → current scope/TODO (auth/billing phases from `.env.example`).
- **AGENTS.md**: add `script/*` commands to "Project commands" (prefer `script/test` before pushing, `script/setup` on fresh clone); update architecture section: DB schema/migrations live in `packages/db` (import via `@geoswap/db/schema`, `@database` alias is gone), seed data in root `seeds/`; add `docs/architecture.md` to read-first list.

## Order & risks

One commit per phase, in the order above (docs last so they describe the final structure).

- The `@database` alias appears in three configs (tsconfig, vite, vitest) — miss one and typecheck or tests break loudly; `npm run typecheck` catches it.
- CI migration step must move to the new journal path in the same commit as the extraction, or a future first migration would be silently skipped on deploy.
- Vite must compile `@geoswap/db` TS source from node_modules symlink — already proven by `@geoswap/core`/`@geoswap/ui` consumption in the same app.
- `docker compose --wait` needs Compose v2.1+ (fine on current Docker).
- Run `npm run format` before committing (import-sort rewrites touched files).

## Verification

- `bash -n script/*`; `shellcheck script/*` if available.
- `./script/test` — typecheck (all 5 workspaces) + vitest + lint + format:check, no Docker needed.
- `./script/server web` → `curl localhost:5174/` renders landing; `curl "localhost:5174/api/health?db=1"` → `{"ok":true,...,"db":"ok"}` (proves compose file in new location + neon proxy + `@geoswap/db/schema` import resolving through vite).
- `./script/server extension` launches WXT dev unchanged.
- `npm run build:web` production build.
- `npm run db:generate` from root produces output under `packages/db/migrations/` (proves drizzle config relocation) — discard the result if schema is still empty.
- Fresh-clone simulation: `git clone . /tmp/geoswap-fresh && cd /tmp/geoswap-fresh && ./script/setup && ./script/test` — shipped `.env.example` values match compose defaults, so this must pass with zero manual edits.

## Critical files

- `packages/db/{package.json,tsconfig.json,src/schema.ts,drizzle.config.ts,docker-compose.yml,.env.example}` (new/moved)
- `apps/web/app/lib/db.server.ts` (the single `@database` importer)
- `apps/web/{package.json,tsconfig.json,vite.config.ts,vitest.config.ts}` (alias + script removal)
- `.github/workflows/deploy-web.yml` (migration step paths)
- `eslint.config.mjs` (add db tsconfig to project array)
- `script/_common.sh`, `script/{bootstrap,setup,update,server,test}` (new)
- `seeds/README.md` (new)
- `README.md`, `AGENTS.md`, `docs/{architecture,dev-workflow,format-taxonomy}.md`
