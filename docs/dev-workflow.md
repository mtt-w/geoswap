# Dev workflow

## The script/ layer

All scripts are safe to re-run; they converge on a good state rather than
assuming a clean slate.

| Script                                                | When                     | What it does                                                                                                                     |
| ----------------------------------------------------- | ------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| `./script/setup [--skip-db]`                          | Fresh clone              | Bootstrap, then start the Docker DB and apply migrations. `--skip-db` for extension-only work without Docker.                    |
| `./script/bootstrap`                                  | (called by the others)   | `mise install` (or plain node), `npm install` (postinstall runs `wxt prepare`), create missing `.env` files from `.env.example`. |
| `./script/update [--skip-db]`                         | After pull/branch switch | Bootstrap + DB up + migrate.                                                                                                     |
| `./script/server [web\|extension\|extension:firefox]` | Start developing         | `update` (with `--skip-db` for extension targets), then the matching dev server. Default target: `web`.                          |
| `./script/test`                                       | Before pushing           | Mirrors CI order: typecheck → tests → lint → format check. Needs no Docker.                                                      |

Set `SKIP_DB=1` in the environment as an alternative to `--skip-db`.

## Web React tooling

The web app uses React Router 8.5.3 and React 19.2.9. The extension remains on
React Router v7. The npm workspace install shares the compatible React patch
version between both apps. See the
[React Router v7-to-v8 migration guide](https://reactrouter.com/upgrading/v7)
for the context, request URL, and configuration changes.

Chrome DevTools discovers the repository through `vite-plugin-devtools-json`.
The Vite config sets `projectRoot` to the repository root, and the plugin
generates and caches the workspace UUID in Vite's cache. In DevTools, select
Connect under Sources → Workspace to grant access to the source files.

React Compiler runs in the web client build through `@rolldown/plugin-babel`
and `reactCompilerPreset()`, matching the extension's compiler setup. The
preset leaves the SSR build alone: the server renders each page once, so
memoization would not help there. Prefer ordinary derived values and callbacks
in components and hooks. The compiler skips functions it cannot safely
optimize, so retain explicit memoization where identity or cache lifetime
matters. The bulk sample preview hook keeps its three memos for that reason.
See the
[React Compiler installation guide](https://react.dev/learn/react-compiler/installation).

ESLint runs `eslint-plugin-react-hooks` (`recommended-latest`) on the web app,
which reports code the compiler skips. Treat those errors as real: removing a
manual memo is only safe while the compiler still compiles that component.

Run only one web dev server per checkout. Stop it before running typecheck:
Vite and `react-router typegen` both replace `.react-router/types`, and
overlapping generators can fail with `ENOTEMPTY` on Windows.

## Database workflow

The local DB is Postgres 18.4, defined in `packages/db/docker-compose.yml`.
Wrangler exposes it to the Worker through the local `HYPERDRIVE` binding, and
root npm scripts delegate database tasks to `@geoswap/db`:

```bash
npm run db:up        # docker compose up -d --wait
npm run db:down
npm run db:generate  # drizzle-kit generate → packages/db/migrations/
npm run db:migrate   # drizzle-kit migrate (reads packages/db/.env)
npm run db:studio
```

Typical schema change: edit `packages/db/src/schema.ts` →
`npm run db:generate` → review the SQL in `packages/db/migrations/` →
`npm run db:migrate`. CI applies migrations on push to `main` before
deploying, so keep them backward-compatible (additive first).

Postgres 18 uses `/var/lib/postgresql` as the official container volume path.
The compose project therefore uses a new `pgdata18` volume; an old Postgres 17
development volume is left untouched rather than being upgraded in place.

## Test accounts

Two shared accounts cover the signed-in web app in local development. Use
them for manual and agent browser checks rather than signing up new users.

| Email                      | Password           | Tier   |
| -------------------------- | ------------------ | ------ |
| `design-pro@geoswap.test`  | `DesignReview123!` | `pro`  |
| `design-free@geoswap.test` | `DesignReview123!` | `free` |

They live only in the local Docker database and exist nowhere else. The
`.test` domain can't receive mail. Sign in at `http://localhost:5174/login`:
auth only accepts that port.

If the accounts are missing, for example after a fresh clone or a new
database volume, recreate them:

1. Start the web dev server (`./script/server web`) and sign up each email at
   `/signup` with the password above.
2. Grant Pro to the Pro account. Signup always creates `free` users, and the
   tier can't be set from the signup form:

   ```bash
   docker compose -f packages/db/docker-compose.yml exec postgres \
     psql -U postgres -d geoswap \
     -c "update \"user\" set tier = 'pro' where email = 'design-pro@geoswap.test'"
   ```

   The next page load shows the Pro tier.

## Seeds

Seed data files live in root `seeds/` (see `seeds/README.md`); runner
scripts will live in `packages/db/scripts/` and be called from
`script/setup`. None exist yet.

## Troubleshooting

- **Docker not running** — `script/setup`/`update` fail at
  `docker compose up`. Start Docker Desktop (WSL: enable the distro under
  Docker Desktop → Settings → Resources → WSL integration), or use
  `--skip-db`.
- **Port 5432 busy** — another Postgres or a stale compose project
  is bound. `npm run db:down`, or find the culprit with `docker ps` /
  `lsof -i :5432`.
- **`mise` not trusted** — on a fresh checkout mise may refuse
  `mise.toml`; run `mise trust` in the repo root.
- **`node`/`npm` not on PATH** — the repo pins node via `mise.toml`; either
  install mise (scripts pick it up automatically) or install node 22.x
  yourself.
- **Prettier flags every file on Windows** — the checkout predates
  `.gitattributes` and has CRLF line endings. With a clean tree, run
  `git rm -r -q --cached . && git reset -q --hard` to check it out again
  as LF.
- **`You must be logged in to use wrangler dev in remote mode`** — the
  Flagship `FLAGS` binding is remote-only, so `script/server web` needs
  `npx wrangler login` once per machine (rerun it if the token expires).
- **Delayed `internal error; reference = ...` in groups of three** — older
  Cloudflare tooling created unused RPC sessions for remote bindings, which
  could fail even while HTTP requests succeeded. The web app requires at least
  Cloudflare Vite plugin 1.54.7 and Wrangler 4.131.0, which include the
  [upstream fix](https://github.com/cloudflare/workers-sdk/pull/15432). Restart
  the dev server after updating. `FLAGS` explicitly uses `remote: true` to keep
  evaluating the hosted feature flags during local development.
- **`submit*` scripts can't find `.output/*.zip` on Windows** — npm ran
  outside mise and fell back to cmd.exe, which doesn't expand globs. Use the
  `script/` commands or `mise exec -- npm ...`, or put mise's shims on PATH as
  described in the README.
- **Type errors in `apps/extension` after clean checkout** — WXT's generated
  types are missing; `npm install` (postinstall runs `wxt prepare`) or
  `npm --workspace @geoswap/extension run prepare:wxt`.
- **Hyperdrive binding errors** — keep `localConnectionString` in
  `apps/web/wrangler.jsonc` pointed at the Docker Postgres instance and verify
  that its Hyperdrive ID exists in the target Cloudflare account.
- **`db:generate` says "No schema changes"** — the schema barrel
  (`packages/db/src/schema.ts`) is still empty; that's expected until the
  first tables land.
