# GeoSwap

GeoSwap is a coordinate toolkit: a browser extension and a web app that
validate and visualize geographic coordinates. It parses many coordinate
formats, shows both possible interpretations when the order is ambiguous
(Y,X vs X,Y), and converts results to other formats for easy reuse.

## Workspace structure

npm workspaces monorepo — see [docs/architecture.md](docs/architecture.md)
for the full picture.

- `apps/extension/` — WXT browser extension (popup UI, typed storage)
- `apps/web/` — React Router web app on Cloudflare Workers
- `packages/core/` — `@geoswap/core`: coordinate parsing and conversion
- `packages/ui/` — `@geoswap/ui`: shared UI pieces
- `packages/db/` — `@geoswap/db`: Drizzle schema, migrations, local DB
- `seeds/` — seed data files (convention established, none yet)
- `script/` — standard dev workflow entry points
- `docs/` — architecture, dev workflow, format taxonomy

## Tech stack

React 19, TypeScript, Chakra UI v3, WXT (extension), React Router framework
mode + Cloudflare Workers (web), Drizzle ORM + PlanetScale Postgres through
Cloudflare Hyperdrive (db), MapLibre
GL (maps), Vitest, ESLint, Prettier.

## Standard scripts

| Command                             | Purpose                                                       |
| ----------------------------------- | ------------------------------------------------------------- |
| `./script/setup`                    | One-command fresh-clone setup (add `--skip-db` for no Docker) |
| `./script/server web`               | Update deps/DB, then start the web dev server                 |
| `./script/server extension`         | Update deps, then start extension dev (Brave)                 |
| `./script/server extension:firefox` | Same, for Firefox                                             |
| `./script/update`                   | Refresh after pull/branch switch                              |
| `./script/test`                     | Typecheck + tests + lint + format check (mirrors CI)          |

Underlying npm scripts still work directly: `npm run dev:web`,
`npm run dev:extension`, `npm run build:extension`, `npm run build:web`,
`npm test`, `npm run typecheck`, `npm run lint`, `npm run format:check`,
and the `db:*` family below.

## Getting started

Prerequisites: [mise](https://mise.jdx.dev/) (pins node 22) and Docker
(for the web app's local database; extension-only work needs neither
Docker nor any env setup). The web dev server runs entirely locally and needs
no Cloudflare login.

On Windows, the same `./script/...` commands work from Git Bash or PowerShell
(`script/*.ps1` hand off to Git Bash, since plain `bash` is usually WSL);
Docker Desktop provides `docker`.
`mise.toml` points npm at Git Bash there, so npm scripts get the same POSIX
shell as on macOS/Linux (the `submit*` scripts rely on `*` globs). The
`script/` commands pick this up automatically. For direct `npm`/`node` use,
put mise's shims on PATH in `~/.bashrc` (`mise activate bash` writes
Windows-style PATH entries that break Git Bash):

```bash
export PATH="$(cygpath -u "$LOCALAPPDATA")/mise/shims:$PATH"
unalias node 2>/dev/null  # Git Bash's `winpty node.exe` alias bypasses the shim
```

```bash
git clone <repo> && cd geoswap
./script/setup          # or: ./script/setup --skip-db
./script/server web     # or: ./script/server extension
```

`setup` installs the toolchain and dependencies, creates `.env` files from
their examples, starts the local database, and applies migrations.

Manual fallback without the scripts:

```bash
npm install
cp apps/web/.env.example apps/web/.env
cp packages/db/.env.example packages/db/.env
npm run db:up
npm run dev:web         # or: npm run dev:extension
```

## Database workflow

Schema lives in `packages/db/src/schema.ts`; the local PostgreSQL 18.4 database
is defined in `packages/db/docker-compose.yml`. Wrangler maps the `HYPERDRIVE`
binding to it during local development. From the repo root:

```bash
npm run db:up          # start the local DB (docker compose, waits for healthy)
npm run db:generate    # generate migrations from schema changes
npm run db:migrate     # apply migrations
npm run db:studio      # browse the DB
npm run db:down        # stop the local DB
```

See [docs/dev-workflow.md](docs/dev-workflow.md) for the full workflow and
troubleshooting (Docker, ports, mise, `db.localtest.me`).

## Web authentication

The web app uses Better Auth with Google OAuth and the Drizzle tables in
`packages/db/src/auth.ts`. For local development, fill in
`BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `OAUTH_PROXY_SECRET`,
`GOOGLE_CLIENT_ID`, and `GOOGLE_CLIENT_SECRET` in `apps/web/.env`, then apply
the auth migration with `npm run db:migrate`.

Local development uses Google's localhost callback directly:

- Local: `http://localhost:5174/api/auth/callback/google`

Better Auth's OAuth Proxy routes deploy-preview flows through the stable
production callback registered with Google:

- Production: `https://geoswap.io/api/auth/callback/google`

`OAUTH_PROXY_SECRET` must have the same value in deploy previews and the
production Worker. It is separate from `BETTER_AUTH_SECRET` so sharing it
across environments cannot forge sessions. Local development does not require
the proxy secret.

The web deployment workflow syncs `BETTER_AUTH_SECRET`, `OAUTH_PROXY_SECRET`,
and `GOOGLE_CLIENT_SECRET` from GitHub Actions secrets, plus `GOOGLE_CLIENT_ID`
from a GitHub Actions variable, to Cloudflare Worker bindings on production
deploys and preview uploads. `BETTER_AUTH_URL` is the non-secret production
variable in `apps/web/wrangler.jsonc`.

## Feature flags

The web app gates unreleased functionality with Cloudflare Flagship:

- `web-auth` controls the authentication UI and `/api/auth/*` routes.
- `web-location-preview` controls the homepage location preview for visitors
  who are not signed in.

Each flag fails closed: a missing binding, missing flag, or evaluation failure
resolves to `false`. Each request includes an `environment` targeting value:

- `local` for `localhost` and `127.0.0.1`.
- `preview` for `*-geoswap-web.mttwllms.workers.dev`.
- `production` for `geoswap.io` and unknown hosts.

The Worker binding and Flagship app ID are configured in
`apps/web/wrangler.jsonc`.

In the hosted app, each flag has a `false` default variant and a rule that
returns `true` when `environment` equals `local` or `preview`. Production
continues to receive `false` without requiring a redeploy.

Local development doesn't use the hosted app. The dev server reads Flagship's
local flag store in `apps/web/.wrangler/state`, and `script/setup` and
`script/update` create both flags there, turned on, when they are missing. They
never overwrite a flag that already exists, so local changes survive. Manage
local flags with `--local`, which needs no login:

```bash
cd apps/web
npx wrangler flagship flags list e455104a-19d5-43c4-937b-5b0602acb555 --local
npx wrangler flagship flags disable e455104a-19d5-43c4-937b-5b0602acb555 web-auth --local
```

To copy the hosted flags into the local store, run
`npx wrangler flagship flags pull <APP_ID>` from `apps/web`. It needs
`npx wrangler login` and overwrites local flags with the same keys.

Deploy previews currently inherit the production Worker's Hyperdrive binding, so
preview sign-ins write auth records to the production database. If preview or
staging usage grows, set up a separate database backend and Worker environment
to isolate non-production auth data before enabling broader testing.

## Coordinate parsing

Parsing and conversion live in `packages/core/src/parseUniversal/`; the
entry point is `packages/core/src/parseUniversal/index.ts`. GeoJSON input
supports `Point` and `Feature<Point>` objects. The lat/lon format taxonomy
and distinct packed formats are documented in
[docs/format-taxonomy.md](docs/format-taxonomy.md).

## Deployment

The web app deploys to Cloudflare Workers via GitHub Actions
(`.github/workflows/deploy-web.yml`):

- Pushes to `main` run migrations, then deploy with `wrangler deploy`.
- Pull requests upload a preview version with `wrangler versions upload`
  and post the preview URL as a PR comment. Previews never affect
  production traffic.

The workflow needs these GitHub Actions repository secrets:

- `CLOUDFLARE_API_TOKEN` — an account token created from the "Edit Cloudflare
  Workers" template.
- `CLOUDFLARE_ACCOUNT_ID`.
- `DATABASE_URL` — a direct PlanetScale connection used only for migrations.
- `BETTER_AUTH_SECRET`.
- `OAUTH_PROXY_SECRET`.
- `GOOGLE_CLIENT_SECRET`.

It also needs the `GOOGLE_CLIENT_ID` GitHub Actions repository variable. The
workflow publishes the auth bindings to the Worker automatically. The
application's runtime database credential stays in Hyperdrive; GitHub only
stores the separate direct connection used by the migration job.

The `HYPERDRIVE` binding in `apps/web/wrangler.jsonc` targets the production
PlanetScale Postgres database. Disable caching on the existing configuration
before enabling authentication traffic:

```bash
npx wrangler hyperdrive update 6e40c2a51be0438ea2fe4e2c75032de0 \
  --caching-disabled
```

To recreate the configuration, use:

```bash
npx wrangler hyperdrive create geoswap-postgres \
  --connection-string="postgresql://<role>:<password>@<host>:5432/<database>?sslmode=verify-full" \
  --caching-disabled
```

Caching must be disabled because the current database traffic is authentication
and session state, which requires read-after-write consistency. Use a
user-defined PlanetScale application role for Hyperdrive; reserve the default
role for administration and migrations.

To deploy manually from a local checkout:

```bash
npx wrangler login
npm run deploy:web
```

The browser extension releases through two workflows:

- **Extension: Release** (`.github/workflows/release-extension.yml`) — the
  normal path. Run it from the Actions tab and pick `patch`, `minor`, or
  `major` (or supply an explicit version to resync after a store-side
  rollback). It bumps `apps/extension/package.json`, syncs the lockfile,
  commits, tags `extension-v<version>`, pushes, and dispatches the deploy —
  the version and tag can never disagree. CLI equivalent:
  `gh workflow run release-extension.yml -f bump=patch`.
- **Extension: Build & Submit** (`.github/workflows/deploy-extension.yml`) —
  the machinery: builds, tests, and submits to Chrome and Firefox. Normally
  triggered by the release workflow, but also runs on a manually pushed
  `extension-v*` tag (which must match the package version — mismatches fail
  within seconds). Re-run it against an existing tag to retry a failed
  deploy; run it with `dry-run` to validate both store credentials without
  uploading.

Before a `minor` or `major` release, add its entry to
`packages/core/src/releaseNotes.ts`: the extension's tests fail without it,
and the entry is what users see in "What's new" and on `/changelog`. Release
with the bump type rather than editing the version by hand: the release
workflow sets it.

To roll back a release, roll forward: `git revert` the bad change and release
a `patch`. Avoid the stores' rollback UI — it publishes a new version number
the repo doesn't know about; if that happens, resync by releasing with an
explicit version above the live one. Details in
[the release design doc](docs/superpowers/specs/2026-07-22-extension-release-automation-design.md).

The extension workflows need the repository variables
`CHROME_API_VERSION` (`v2`), `CHROME_EXTENSION_ID`, `CHROME_PUBLISHER_ID`,
`CHROME_SERVICE_ACCOUNT_CLIENT_EMAIL`, `FIREFOX_EXTENSION_ID`, and
`FIREFOX_JWT_ISSUER`, plus the repository secrets
`CHROME_SERVICE_ACCOUNT_PRIVATE_KEY` and `FIREFOX_JWT_SECRET`.

Chrome uploads use the Chrome Web Store API v2 as a Google Cloud service
account, `geoswap-cws-publish` in the GeoSwap Publishing project. The account
must stay listed under Service account in the store's developer dashboard
settings. `CHROME_SERVICE_ACCOUNT_PRIVATE_KEY` holds the `private_key` from its
JSON key, with real line breaks. To replace the key, add a new one on the
service account's Keys tab, update the secret, then delete the old key.

## Pro-feature roadmap

The foundations are being built in phases:

- Phase A — complete: Cloudflare deployment, `@geoswap/db`, local Postgres,
  migrations, and the standard `script/` workflow.
- Phase B — complete: Better Auth, Google OAuth, email/password auth, auth
  tables, the first Drizzle migration, and login, signup, and account views.
- Phase C — next: Stripe billing (test mode first).
- Seed data + runners in `seeds/` / `packages/db/scripts/` once those
  tables exist.
