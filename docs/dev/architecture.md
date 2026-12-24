# Architecture

## Workspace map

npm workspaces monorepo: deployable apps under `apps/`, shared libraries
under `packages/`. `packages/core` builds ESM + declarations via `tsdown` as the
unscoped `geoswap` npm package (`npm run build:package`), while `packages/ui`
ships raw TypeScript source compiled by app bundlers.

```
apps/
  extension/   WXT browser extension (the original GeoSwap product)
  web/         React Router web app on Cloudflare Workers
packages/
  core/        geoswap — coordinate parsing/conversion (parseUniversal),
               projections, offline country lookup, bulk conversion, and geocode adapter
  ui/          @geoswap/ui — shared UI pieces, theme, converter workspace, preferences, release notes
script/        dev workflow entry points; see docs/dev/dev-workflow.md
docs/          contributor docs
```

## Tech stack

- **Extension** (`apps/extension`): WXT, React 19 + React Compiler, React
  Router (`MemoryRouter`), Chakra UI v3, WXT typed storage synced through
  browser storage. Only the `storage` permission is declared. A background
  script listens for `runtime.onInstalled` to set up release notes and open
  the changelog after a major update. See
  [Extension permissions](#extension-permissions) before adding any.
- **Web** (`apps/web`): React Router v8 framework mode with SSR and React
  Compiler, deployed to Cloudflare Workers via the Cloudflare Vite plugin.
  Chakra UI v3, MapLibre GL through `react-map-gl/maplibre`, Web Worker bulk
  conversion via `bulk.worker.ts` + PapaParse, browser `localStorage`
  preferences (`geoswap:preferences`).
- **Core** (`packages/core`, published as `geoswap`): dependency-light parsing,
  conversion, proj4js alternate projections, offline country lookup, bulk
  CSV/TXT/GeoJSON pipeline, and BYO-key reverse geocoding adapter, built with
  `tsdown` and tested with Vitest.

## Data flow

```
User input -> detectFormat() updates the format selector (display only)
Submit -> parseSubmittedCoordinates() -> parseUniversal() [geoswap]
   extension: ParseResult -> WXT storage.sync -> Home view renders stored
              result (never reparses on render)
   web:       ParseResult rendered directly on the client (url ?q= on /convert)
```

All coordinate conversions (single, interactive map point picking, alternate
map projections, bulk CSV/TXT/GeoJSON conversion, and country/sea/ocean
lookups) run entirely on the client device. GeoSwap stores no user accounts,
sessions, or coordinate history on servers.

The Cloudflare Worker (`apps/web/workers/app.ts`) creates a
`RouterContextProvider` per request using `createCloudflareContext()` in
`apps/web/app/lib/cloudflare.server.ts`, and permanently redirects retired
`/app/*` bookmarks to the public pages via
`apps/web/app/lib/legacyAppPaths.server.ts` (`/app`, `/app/convert` → `/convert`;
`/app/bulk` → `/bulk`; `/app/preferences` → `/convert`; `/app/account` and
`/app/history` → `/`).

Web routes: `/`, `/convert`, `/bulk`, `/changelog`, `/privacy-policy`, and
`/api/health`. Query strings stay redacted from Cloudflare logs via
`observability.redact_query_string: true` in `apps/web/wrangler.jsonc` so
coordinates in `/convert?q=...` never reach server logs.

## Extension permissions

The extension declares only `storage`. Chrome disables an extension after an
update that adds a permission with an install warning, until the user approves
it, so new permissions must not trigger one.

- **No permission needed:** calling web APIs that allow CORS, opening a tab with
  `tabs.create`, and anything that runs locally.
- **No Chrome warning:** `contextMenus`, `activeTab` and `scripting`. Use these
  for right-click features. `activeTab` reaches the current tab only when the
  user picks the menu item.
- **Warns, so must be optional:** access to every site. Declare `<all_urls>`
  under `optional_host_permissions`, then ask for it at runtime:
  - Call `browser.permissions.request()` first in the click handler. Firefox
    rejects it if anything is awaited before it.
  - Ask from a full extension page, not the popup, which the prompt can close.
  - Register the content script with `scripting.registerContentScripts` after
    it's granted, and handle `permissions.onRemoved`.

Before releasing a new permission, update from the previous build in Chrome and
Firefox and check the extension stays enabled with no prompt.

## CI & Deploy pipeline

`.github/workflows/ci.yml`:

- Runs on every push to `main` and every pull request (including forks, with no
  secrets): `npm ci`, `npm run typecheck`, `npm test`, `npm run lint`,
  `npm run format:check`, `npm run build:package`, `npm run build:web`,
  `npm run build:extension`.

`.github/workflows/deploy-web.yml`:

1. Runs only on pushes to `main` and same-repository PRs touching web-relevant
   paths (fork PRs skip cleanly).
2. On push to `main`: `wrangler deploy`.
3. On same-repository PRs: `wrangler versions upload` publishes a preview and a
   bot comment posts the URL.

The extension releases separately via two chained workflows:
`release-extension.yml` ("Extension: Release", dispatched manually) bumps the
version, commits, tags `extension-v<version>`, and dispatches
`deploy-extension.yml` ("Extension: Build & Submit"), which builds and submits
to the Chrome and Firefox stores. See [releasing.md](releasing.md).

Release notes live in `packages/ui/src/releaseNotes/index.ts`. The extension shows
the ones a user hasn't seen after a major or minor update ("What's new", with
the last seen version in `local:lastSeenVersion`), and the web app lists them
all on `/changelog`.

The `geoswap` npm package releases through `release-package.yml` ("Package:
Release") and `publish-package.yml` ("Package: Publish"), matching the
extension's tag-verified pattern with `geoswap-v*` tags.

## Environment handling

- `apps/extension/.env` — optional WXT dev flags.
  `apps/extension/.env.submit` holds store-submission secrets and is never
  created or touched by scripts.
- Every `.env` is gitignored; `script/bootstrap` copies `.env.example` when
  present.

## The script/ layer

`script/{bootstrap,setup,update,server,test}` are the standard entry points
("scripts-to-rule-them-all"). They wrap the npm scripts and route node through
mise when available. Details in [dev-workflow.md](dev-workflow.md).
