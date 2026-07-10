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
mode + Cloudflare Workers (web), Drizzle ORM + Postgres/Neon (db), MapLibre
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
Docker nor any env setup).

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

Schema lives in `packages/db/src/schema.ts`; the local DB (Postgres 17 +
Neon local proxy) is defined in `packages/db/docker-compose.yml`. From the
repo root:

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

Better Auth's OAuth Proxy routes local and deploy-preview flows through the
stable production callback registered with Google:

- Production: `https://geoswap.io/api/auth/callback/google`

`OAUTH_PROXY_SECRET` must have the same value locally and in the production
Worker. It is separate from `BETTER_AUTH_SECRET` so sharing it across
environments cannot forge sessions.

Set the production credentials as Cloudflare Worker secrets with
`wrangler secret put`; `BETTER_AUTH_URL` is the non-secret production variable
in `apps/web/wrangler.jsonc`.

## Feature flags

The web app gates unreleased functionality with Cloudflare Flagship:

- `web-auth` controls the authentication UI and `/api/auth/*` routes.

The flag fails closed: a missing binding, missing flag, or evaluation failure
resolves to `false`. Each request includes an `environment` targeting value:

- `local` for `localhost` and `127.0.0.1`.
- `preview` for `*-geoswap-web.mttwllms.workers.dev`.
- `production` for `geoswap.io` and unknown hosts.

The Worker binding and Flagship app ID are configured in
`apps/web/wrangler.jsonc`.

Flagship has no local flag store; `wrangler dev` evaluates the same live app.
Enable the flag with a `false` default variant, then add rules that return
`true` when `environment` equals `local` or `preview`. Production continues to
receive `false` without requiring a redeploy.

Deploy previews currently inherit the production Worker's database binding, so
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

The workflow needs two repository secrets: `CLOUDFLARE_API_TOKEN`
(an account token created from the "Edit Cloudflare Workers" template)
and `CLOUDFLARE_ACCOUNT_ID`, plus `DATABASE_URL` for migrations.

To deploy manually from a local checkout:

```bash
npx wrangler login
npm run deploy:web
```

## Pro-feature roadmap

The foundations are being built in phases:

- Phase A — complete: Cloudflare deployment, `@geoswap/db`, local Postgres,
  migrations, and the standard `script/` workflow.
- Phase B — complete: Better Auth, Google OAuth, auth tables, and the first
  Drizzle migration.
- Phase C — next: Stripe billing (test mode first).
- Seed data + runners in `seeds/` / `packages/db/scripts/` once those
  tables exist.
