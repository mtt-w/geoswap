# Architecture

## Workspace map

npm workspaces monorepo: deployable apps under `apps/`, shared libraries
under `packages/`. Library packages ship raw TypeScript source (no build
step) — consumers compile them through their own bundlers.

```
apps/
  extension/   WXT browser extension (the original GeoSwap product)
  web/         React Router web app on Cloudflare Workers
packages/
  core/        @geoswap/core — coordinate parsing/conversion (parseUniversal)
  ui/          @geoswap/ui — shared UI pieces
  db/          @geoswap/db — Drizzle schema, migrations, drizzle-kit config,
               local docker-compose DB
seeds/         seed data files (CSV/JSON); see seeds/README.md
script/        dev workflow entry points; see docs/dev-workflow.md
docs/          this directory
```

## Tech stack

- **Extension** (`apps/extension`): WXT, React 19 + React Compiler, React
  Router (`MemoryRouter`), Chakra UI v3, WXT typed storage synced through
  browser storage. Only the `storage` permission is declared.
- **Web** (`apps/web`): React Router framework mode with SSR, deployed to
  Cloudflare Workers via the Cloudflare vite plugin. Chakra UI v3, MapLibre
  GL through `react-map-gl/maplibre`.
- **Core** (`packages/core`): dependency-light parsing/conversion library,
  tested with Vitest.
- **DB** (`packages/db`): Drizzle ORM on Postgres. Locally, docker-compose
  runs Postgres 17 plus Neon's local HTTP proxy so the worker can use the
  `neon-http` driver against a local DB. Production uses Neon.

## Data flow

```
User input -> detectFormat() updates the format selector (display only)
Submit -> parseSubmittedCoordinates() -> parseUniversal() [@geoswap/core]
   extension: ParseResult -> WXT storage.sync -> Results view renders stored
              result (never reparses on render)
   web:       ParseResult rendered directly by the route/view
```

The web worker creates its DB handle via `createDb()`
(`apps/web/app/lib/db.server.ts`), importing the schema barrel from
`@geoswap/db/schema`. When `DATABASE_URL` points at `db.localtest.me`, the
driver's HTTP endpoint is rerouted to the local Neon proxy on port 4444.

## Deploy pipeline

`.github/workflows/deploy-web.yml`:

1. On every push/PR touching web-relevant paths: `npm ci`, typecheck, test,
   `npm run build:web`.
2. On push to `main`: run drizzle migrations (guarded on
   `packages/db/migrations/meta/_journal.json` existing) against the
   production `DATABASE_URL` secret, then `wrangler deploy`. Migrations run
   before deploy, so they must stay backward-compatible with the currently
   deployed worker (additive first).
3. On PRs: `wrangler versions upload` publishes a preview and a bot comment
   posts the URL.

The extension deploys separately via its own workflow.

## Environment handling

- `apps/web/.env` — read by the Cloudflare vite plugin as worker bindings in
  local dev. Production values are `wrangler secret put` secrets.
- `packages/db/.env` — read by the drizzle-kit CLI via dotenv. In CI the
  `DATABASE_URL` env var wins because dotenv never overrides existing
  variables.
- `DATABASE_URL` is **deliberately duplicated** in both files: two different
  runtimes (worker vs. CLI) read it from two different places.
- `apps/extension/.env` — WXT dev flags. `apps/extension/.env.submit` holds
  store-submission secrets and is never created or touched by scripts.
- Every `.env` is gitignored; `script/bootstrap` creates each one from its
  `.env.example` when missing.

## The script/ layer

`script/{bootstrap,setup,update,server,test}` are the standard entry points
("scripts-to-rule-them-all"). They wrap the npm scripts, route node through
mise when available, and manage the local DB lifecycle. Details in
[docs/dev-workflow.md](./dev-workflow.md).
