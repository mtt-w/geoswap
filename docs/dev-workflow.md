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
