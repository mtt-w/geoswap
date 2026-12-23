# GeoSwap

GeoSwap is a coordinate toolkit: a browser extension and a web app that
validate, convert, and visualize geographic coordinates. It parses many
coordinate formats, shows both possible interpretations when the order is
ambiguous (Y,X vs X,Y), runs bulk file conversions in your browser, and converts
results across geodetic, grid, geocentric, and projected coordinate systems.

## Workspace structure

npm workspaces monorepo — see [docs/architecture.md](docs/architecture.md)
for the full picture.

- `apps/extension/` — WXT browser extension (popup UI, typed sync storage)
- `apps/web/` — React Router web app on Cloudflare Workers
- `packages/core/` — `geoswap`: publishable npm package for coordinate parsing, conversion, projections, offline country lookup, bulk conversion, and reverse geocoding adapters
- `packages/ui/` — `@geoswap/ui`: shared UI components, theme, converter workspace, and settings
- `seeds/` — sample datasets for local development (`bulk-conversion-test.csv`)
- `script/` — standard dev workflow entry points
- `docs/` — architecture, dev workflow, format taxonomy

## Tech stack

React 19, TypeScript, Chakra UI v3, WXT (extension), React Router v8 framework
mode + Cloudflare Workers (web), MapLibre GL + OpenFreeMap (maps), proj4js
(projections), PapaParse (client-side CSV/TXT bulk conversion), Vitest, ESLint,
Prettier.

## Standard scripts

| Command                             | Purpose                                              |
| ----------------------------------- | ---------------------------------------------------- |
| `./script/setup`                    | One-command fresh-clone setup                        |
| `./script/server web`               | Refresh deps, then start the web dev server          |
| `./script/server extension`         | Refresh deps, then start extension dev (Brave)       |
| `./script/server extension:firefox` | Same, for Firefox                                    |
| `./script/update`                   | Refresh after pull/branch switch                     |
| `./script/test`                     | Typecheck + tests + lint + format check (mirrors CI) |

Underlying npm scripts still work directly: `npm run dev:web`,
`npm run dev:extension`, `npm run build:package`, `npm run build:extension`,
`npm run build:web`, `npm test`, `npm run typecheck`, `npm run lint`,
`npm run format:check`.

## Getting started

Prerequisites: [mise](https://mise.jdx.dev/) (pins Node 22). The web app and
extension run entirely locally on your machine with no database or external
account required.

On Windows, the same `./script/...` commands work from Git Bash or PowerShell
(`script/*.ps1` hand off to Git Bash, since plain `bash` is usually WSL).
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
./script/setup
./script/server web     # or: ./script/server extension
```

Manual fallback without the scripts:

```bash
npm install
npm run dev:web         # or: npm run dev:extension
```

## Coordinate parsing

Parsing and conversion live in `packages/core/src/parseUniversal/`; the
entry point is `packages/core/src/parseUniversal/index.ts`. GeoJSON input
supports `Point` and `Feature<Point>` objects. The lat/lon format taxonomy
and distinct packed formats are documented in
[docs/format-taxonomy.md](docs/format-taxonomy.md).

## npm package (`geoswap`)

`packages/core/` publishes to npm as the unscoped package `geoswap` (MIT), built
with `tsdown` into ESM + `.d.mts` declarations across subpaths:

- `geoswap` — universal parsing, single-format conversion, format detection
- `geoswap/projections` & `geoswap/projections/definitions` — curated EPSG
  projected systems and `proj4` transforms
- `geoswap/country` & `geoswap/country/names` — offline country and ocean
  lookups
- `geoswap/bulk` — CSV, TXT, and GeoJSON bulk coordinate conversion pipeline
- `geoswap/geocode` — BYO-key `ReverseGeocoder` interface and BigDataCloud
  adapter

It releases via **Package: Release** (`.github/workflows/release-package.yml`),
which bumps `packages/core/package.json`, syncs the lockfile, tags
`geoswap-v<version>`, pushes, and dispatches **Package: Publish**
(`.github/workflows/publish-package.yml`).

Publishing uses npm's
[trusted publishing](https://docs.npmjs.com/trusted-publishers), so there's no
npm token to store. The package's Trusted Publisher setting on npm names this
repository and `publish-package.yml`, with `npm publish` allowed. npm drops a new
setting that hasn't published within two days, so add it just before a release.

## CI & Deployment

Continuous integration (`.github/workflows/ci.yml`) runs typechecking, tests,
linting, formatting checks, and builds across all workspaces on every push to
`main` and every pull request (including external forks) with no secrets
required.

The web app deploys to Cloudflare Workers via GitHub Actions
(`.github/workflows/deploy-web.yml`):

- Pushes to `main` deploy with `wrangler deploy`.
- Same-repository pull requests upload a preview version with
  `wrangler versions upload` and post the preview URL as a PR comment. Previews
  never affect production traffic, and fork PRs skip the deploy job cleanly.

The workflow needs these GitHub Actions repository secrets:

- `CLOUDFLARE_API_TOKEN` — an account token created from the "Edit Cloudflare
  Workers" template.
- `CLOUDFLARE_ACCOUNT_ID`.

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
`packages/ui/src/releaseNotes/index.ts`: the extension's tests fail without it,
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

## Contributing & License

Contributions are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md). To report a
security issue, see [SECURITY.md](SECURITY.md).

Licensed under the [MIT License](LICENSE).
