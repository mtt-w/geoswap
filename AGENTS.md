# Codex instructions for this repo

## Read these first

This is the canonical instruction file for GeoSwap agents. The old
`.github/copilot-instructions.md` file intentionally points back here.

For the workspace layout, tech stack, data flow, deploy pipeline, and env
handling, read `docs/architecture.md` first.

Parser-specific guidance now lives in the repo-local skill:

- `.agents/skills/geoswap-coordinate-parser/SKILL.md`
  (Use it when touching `packages/core/src/parseUniversal/` or extension
  submit-time parser flow.)

## Must-follow rules (non-negotiable)

1. Follow existing patterns first:
   - Match the repo's TypeScript/React conventions, file structure, and naming.
   - Don't introduce new frameworks/libraries unless explicitly requested.
   - Prefer alias imports over path imports.

2. Keep diffs tight:
   - Make the smallest change that solves the problem.
   - No drive-by refactors, renames, reformatting, or dependency churn.

3. Don't guess:
   - If a requirement is unclear, inspect relevant code and state assumptions.
   - Prefer reading existing utilities/types over inventing new ones.

4. Safety + privacy:
   - Never add or log secrets/tokens.
   - Don't add tracking/analytics.
   - Treat user inputs as untrusted; validate/guard accordingly.

5. Maintain compatibility:
   - Don't break exported APIs/extension behavior without calling it out explicitly.
   - Avoid breaking changes to storage formats, query params, or URL schemas unless requested.

6. Testing/validation is required:
   - Don't claim "fixed" unless you ran the appropriate commands below, or explicitly say you could not.
   - Treat tests as first class citizens. Always add/create tests with feature development.

## Project overview

GeoSwap is a coordinate toolkit with a WXT browser extension and a
Cloudflare-targeted React Router web app. Users enter coordinates in multiple
formats, and the product helps resolve coordinate-order ambiguity by showing
both valid interpretations with maps and converted outputs.

Core value prop: instantly resolve ambiguous coordinate order (Y,X vs X,Y) with
visual confirmation.

## Architecture

- Repo shape: npm workspaces with `apps/{extension,web}` and `packages/{core,ui,db}`; seed data convention lives in root `seeds/`.
- Extension: WXT, React 19, React Compiler, React Router `MemoryRouter`, Chakra UI v3.
- Web app: React Router framework mode with SSR enabled and Cloudflare Workers target.
- Maps: MapLibre GL through `react-map-gl/maplibre` with CARTO basemaps.
- Storage: WXT typed storage API (`storage.defineItem`) synced through browser storage.
- Core parser: `packages/core/src/parseUniversal/` is the active parser and converter package.
- Database: schema, migrations, and drizzle config live in `packages/db`. Import the schema via `@geoswap/db/schema` (the old `@database` alias is gone).

Important directories:

- `apps/extension/src/entrypoints/popup/` - Extension popup entry point.
- `apps/extension/src/entrypoints/background.ts` - Background script: `runtime.onInstalled` only (release notes setup, changelog tab on major updates).
- `packages/core/src/releaseNotes.ts` - Extension release notes, shown in the popup's "What's new" and on the web app's `/changelog`.
- `apps/extension/src/router/views/` - Extension views: Home (the converter), Pro, Settings.
- `apps/extension/src/components/coordinateForm/` - Input form and submit parsing flow.
- `packages/ui/src/converter/` - The converter shared by both apps: readings workspace, readings map, conversion rows, and demo samples (`@geoswap/ui/converter`).
- `packages/ui/src/settings/` - Shared settings rows and the coordinate preferences fields (`@geoswap/ui/settings`).
- `apps/extension/src/hooks/useStorage.ts` - Reactive wrapper for WXT storage.
- `apps/web/app/views/` - Web app views.
- `apps/web/app/components/` - Web app UI and layout components.
- `packages/core/src/parseUniversal/` - Universal parser, converters, and tests.

## Project commands (use these exactly)

- Fresh clone: `./script/setup` (add `--skip-db` when Docker is unavailable)
- Full check before pushing: `./script/test` (typecheck + tests + lint + format check, mirrors CI)
- Dev servers: `./script/server [web|extension|extension:debug|extension:firefox]`
  (`extension:debug` also opens a DevTools-attachable Brave with the dev build
  loaded; see `docs/dev-workflow.md#extension-debugging`)
- Install: `npm install`
- Dev (Brave): `npm run dev:extension`
- Dev (Firefox): `npm run dev:extension:firefox`
- Dev (Web): `npm run dev:web`
- Build: `npm run build:extension`
- Build (Firefox): `npm run build:extension:firefox`
- Build (Web): `npm run build:web`
- Typecheck: `npm run typecheck`
- Test: `npm test`
- Format check: `npm run format:check`
- Format (write): `npm run format`
- Chakra snippets: `npm run chakra:add`

For signed-in web checks in the browser, use the local Pro and Free test
accounts in `docs/dev-workflow.md#test-accounts`.

### Codex sandbox Node/npm path

This repo pins Node via `mise.toml`. If the Codex sandbox shell does not have
`node` or `npm` on `PATH`, do not skip validation or claim the toolchain is
unavailable. Run the same project commands through `mise exec --`, for example:

- `mise exec -- npm test`
- `mise exec -- npm run typecheck`
- `mise exec -- npm run format:check`

## Key app flow

```
User types coordinates -> detectFormat() updates the local format selector
Submit button -> parseSubmittedCoordinates() -> parseUniversal() -> storage.sync
                                                             |
                                                  Home view renders stored ParseResult
                                                  without reparsing on render
```

Parsing is submit-driven. Typing may update the selected format hint, but it
must not update result data. Keep `parseUniversal()` calls behind
`parseSubmittedCoordinates()` unless you are working on parser internals or
tests.

## Code patterns

Storage:

- Use WXT typed storage items from `apps/extension/src/utils/storage.ts`.
- `storeSubmittedValue` stores the raw submitted input string.
- `storeSelectedFormat` stores the last submitted/selected format.
- `storeSubmitted` stores the `ParseResult` produced on submit.
- `storeFormatFallback` stores fallback metadata when a selected format fails but auto-detection succeeds.
- Do not make the Home (converter) view reparse from storage. It should render `storeSubmitted` and apply display-only settings such as preferred output formats and precision.

Settings:

- Coordinate preferences (axis order, precision, output formats, padding, altitude) are shared by both apps in `packages/core/src/preferences.ts`. Add them through `CoordinatePreferences`, `defaultCoordinatePreferences`, and `normalizeCoordinatePreferences()` so older stored values remain compatible.
- The extension's `apps/extension/src/utils/settings.ts` builds `UserSettings` on those, adds the development-only switches, and persists through `storeUserSettings`.
- The web app stores them per account in the `user_preference` table, read and written through `apps/web/app/lib/preferences.server.ts`, and edits them on `/app/preferences`.
- Use `outputFormatOptions` as the source of truth for result-format lists and bulk actions. Do not duplicate format keys in Settings UI.

Components and imports:

- Use barrel exports (`index.ts`) for component folders.
- Use the `@/` path alias for extension `src` imports.
- Prefer Chakra UI v3 patterns already in the repo.
- Use Chakra `Select` for dropdowns. Never use Chakra `NativeSelect`.
- Chakra UI snippets live in `apps/extension/src/components/ui/`; add new snippets with `npm run chakra:add`.
- Custom semantic colors include `blue`, `lime`, and `gray`; use Chakra's color palette system (`colorPalette`, semantic tokens, etc.).
- The shared theme (`packages/ui/src/theme/index.ts`) also defines the app surfaces `bg.page`, `bg.surface`, `bg.sunken` and `bg.sunkenHover`, the Pro accent `gold`, the `raised` layer style for primary solid buttons, and the soft-track segment group styling. Use these instead of inline `{ base, _dark }` pairs for those roles. Ask before adding tokens, layer styles, or recipe variants: one-off light/dark pairs stay inline, and one-off restyles don't get variants.

Route placeholders:

- If a route or feature is not implemented yet, add an explicit lightweight "coming soon" placeholder instead of leaving a bare heading or blank screen.

## Pro account features

Keep these listed features intact when working on Pro UI, gating, placeholders,
planning, or future implementation:

- Reverse geocoding: location name from coordinates.
- Saved/Synced History: list of coordinate lookups.
- Bulk conversion: upload CSV/GeoJSON and output CSV of converted coordinates.
- Interactive map mode: click map to get coordinates.
- On-page coordinate popover: right-click or highlight coordinates anywhere on the web and show the full conversion sheet in-page without copying, pasting, or leaving the source page.
- Alternate map projections: proj4js conversion to a curated list of projected systems (national grids, state plane, polar and world projections), chosen in Preferences. The list lives in `packages/core/src/projections/`; regenerate it with `packages/core/scripts/generateCrsDefinitions.mjs`.
- API access: programmatic conversion for your own tools and scripts. Not built yet.

The `useIsProAccount` hook in `apps/extension/src/hooks/useIsProAccount.ts`
controls feature gating. It returns `user.isPro` when auth provides a boolean.
Otherwise, it uses `settings.enableProMode` only in development builds and
returns `false` in production. Keep pro-mode overrides development-only unless
explicitly asked to change production behavior.

## Parser guidance

`parseUniversal` in `packages/core/src/parseUniversal/` is the active universal
parser. The parser accepts common coordinate formats, converts to supported
output formats, handles lat/lng vs lng/lat ambiguity, normalizes Unicode input,
and returns structured errors instead of throwing app-breaking exceptions.

`convertCoordinate(input, outputFormat, options?)` in the same module parses
the same inputs and runs only the converter for one output format, returning
its value as the string the conversion sheet shows. Use it when only one format
is needed.

Currently supported format families include:

- Decimal degrees, degrees decimal minutes, degrees minutes seconds, packed DDM, and packed DMS.
- Labeled latitude/longitude (`lat: 40.446, lng: -79.982`, `{"latitude": …}`, `lat=…&lon=…`). The keys decide the order, so labeled input is never ambiguous; it is detected as the format of its values.
- UTM, MGRS, and USNG, with UPS and polar MGRS (zones A, B, Y, Z) north of 84°N and south of 80°S. UPS input is detected as `UTM`, and the UTM output holds UPS for polar points.
- Maidenhead, ECEF, Geohash, Open Location Code / Plus Code, GARS, GEOREF, GeoJSON Point, and WKT Point.

Known parser constraints:

- Short Plus Code recovery is not supported because it requires nearby reference location context.
- UTM, UPS, MGRS, and USNG are 2D grid systems; altitude is not allowed for those inputs.

When changing parser behavior, use the `geoswap-coordinate-parser` skill, update
focused Vitest coverage in `packages/core/src/parseUniversal/`, and keep
`parseSubmittedCoordinates()` tests aligned with submit-time behavior.

## Expectations for changes

TypeScript:

- Prefer correct types over `any`. If you must use `any`, isolate it and explain why.
- Avoid widening types unnecessarily; keep types narrow and composable.

React:

- Prefer simple components/hooks over abstractions.
- Avoid unnecessary re-renders and avoid adding state when derived values work.

Extension constraints:

- Bundle size matters; the extension runs in browser-extension contexts.
- Use `sync:` storage for cross-device sync and `local:` for device-only data.
- Only the `storage` permission is currently declared in `apps/extension/wxt.config.ts`; do not add permissions casually. Follow `docs/adr/0001-extension-permissions.md` for Pro features that need more.

Code style:

- Keep formatting stable.
- Only run `npm run format` when needed for touched files.

## Agent skills

### Issue tracker

Track issues and specs in GitHub Issues for `designmatty/geoswap`. See `docs/agents/issue-tracker.md`.

### Triage labels

Use `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, and `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Use a single-context layout: root `GLOSSARY.md` and `docs/adr/`. See `docs/agents/domain.md`.
