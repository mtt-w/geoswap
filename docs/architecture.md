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
  browser storage. Only the `storage` permission is declared. A background
  script listens for `runtime.onInstalled` to set up release notes and open
  the changelog after a major update; see
  [ADR 0001](adr/0001-extension-permissions.md) before adding permissions.
- **Web** (`apps/web`): React Router v8 framework mode with SSR and React
  Compiler, deployed to Cloudflare Workers via the Cloudflare Vite plugin.
  Chakra UI v3, MapLibre GL through `react-map-gl/maplibre`.
- **Core** (`packages/core`): dependency-light parsing/conversion library,
  tested with Vitest.
- **DB** (`packages/db`): Drizzle ORM on Postgres. Locally, docker-compose
  runs Postgres 18.4. Production uses PlanetScale Postgres, reached from the
  Worker through Cloudflare Hyperdrive and the `node-postgres` driver.

## Data flow

```
User input -> detectFormat() updates the format selector (display only)
Submit -> parseSubmittedCoordinates() -> parseUniversal() [@geoswap/core]
   extension: ParseResult -> WXT storage.sync -> Home view renders stored
              result (never reparses on render)
   web:       ParseResult rendered directly by the route/view
```

The web worker creates its DB handle via `createDb()`
(`apps/web/app/lib/db.server.ts`), importing the schema barrel from
`@geoswap/db/schema`. It receives the runtime connection string from the
`HYPERDRIVE` binding. In local development Wrangler supplies that binding from
the Docker Postgres `localConnectionString` in `apps/web/wrangler.jsonc`.

The Worker creates a `RouterContextProvider` per request using
`createCloudflareContext()` in `apps/web/app/lib/cloudflare.server.ts`. Loaders
and actions read bindings with `context.get(cloudflareContext)`. Context
instances must stay scoped to one request.

The signed-in app pages live under `/app` (`/app/convert`, `/app/bulk`,
`/app/history`, `/app/account`, `/app/preferences`) and sit under the
`views/appLayout.tsx` layout route; `/app` on its own redirects to
`/app/convert`. Its middleware runs `requireAppSession()` once per request and
stores the result in `appSessionContext`, which those loaders and actions
read. Server middleware only runs when the router requests data from the
server, so every page under the layout needs a loader. The Worker answers the
pages' old paths (`/bulk`, `/history`, `/account`, `/preferences`) with a 301
to their `/app` path, before the router, so bookmarks and emailed links keep
working (`apps/web/app/lib/legacyAppPaths.server.ts`).

The public site is the rest: the homepage, `/convert` (the public converter,
no account needed), `/changelog`, `/privacy-policy` and the auth pages.

`/app/account` manages the account through better-auth's own endpoints (name,
email, password, Google, deletion) and one of ours: the data export,
`GET /api/auth/export-data`, a small better-auth plugin in
`apps/web/app/lib/accountData.server.ts`, so it shares auth's session check
and rate limiting. Deleting an account is a hard delete confirmed by an
emailed link; the user's rows go with it through `onDelete: 'cascade'`, and
anything without a foreign key to `user` must be removed in
`deleteUser.afterDelete`. GeoSwap only uses Google to sign in, so account
rows never keep Google's tokens.

## Deploy pipeline

`.github/workflows/deploy-web.yml`:

1. On every push/PR touching web-relevant paths: `npm ci`, typecheck, test,
   `npm run build:web`.
2. On push to `main`: run drizzle migrations (guarded on
   `packages/db/migrations/meta/_journal.json` existing) against the
   direct PlanetScale `DATABASE_URL` secret, then `wrangler deploy`. Migrations run
   before deploy, so they must stay backward-compatible with the currently
   deployed worker (additive first).
3. On PRs: `wrangler versions upload` publishes a preview and a bot comment
   posts the URL.

The extension releases separately via two chained workflows:
`release-extension.yml` ("Extension: Release", dispatched manually) bumps the
version, commits, tags `extension-v<version>`, and dispatches
`deploy-extension.yml` ("Extension: Build & Submit"), which builds and submits
to the Chrome and Firefox stores. See the README's Deployment section.

Release notes live in `packages/core/src/releaseNotes.ts`. The extension shows
the ones a user hasn't seen after a major or minor update ("What's new", with
the last seen version in `local:lastSeenVersion`), and the web app lists them
all on `/changelog`.

## Environment handling

- `apps/web/.env` — read by the Cloudflare vite plugin for local Worker secrets.
  The database is provided separately through the Wrangler `HYPERDRIVE` binding.
- Auth email (verification, password reset, email change and account
  deletion) goes through the Wrangler
  `EMAIL` `send_email` binding, from `noreply@geoswap.io`
  (`apps/web/app/lib/email/`). It needs no secret. The templates are React
  Email components in `apps/web/app/emails/`, and their logo is
  `apps/web/public/email/logo.png`. Local dev only simulates
  sends: the dev server logs each email and saves it to a file, so open the
  link from there. On the Workers Free plan, deployed Workers can only send to
  addresses verified in the Cloudflare account.
- `packages/db/.env` — read by the drizzle-kit CLI via dotenv. In CI the
  `DATABASE_URL` env var wins because dotenv never overrides existing
  variables.
- `DATABASE_URL` is only for drizzle-kit and CI migrations. The Worker never
  receives the direct PlanetScale credential.
- `apps/extension/.env` — WXT dev flags. `apps/extension/.env.submit` holds
  store-submission secrets and is never created or touched by scripts.
- Every `.env` is gitignored; `script/bootstrap` creates each one from its
  `.env.example` when missing.

## The script/ layer

`script/{bootstrap,setup,update,server,test}` are the standard entry points
("scripts-to-rule-them-all"). They wrap the npm scripts, route node through
mise when available, and manage the local DB lifecycle. Details in
[docs/dev-workflow.md](./dev-workflow.md).
