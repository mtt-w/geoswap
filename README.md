# GeoSwap

GeoSwap is a browser extension that validates and visualizes geographic
coordinates. It parses many coordinate formats, shows both possible
interpretations when the order is ambiguous, and converts results to other
formats for easy reuse.

## Quick start

```bash
npm install
npm run dev:extension
```

For Firefox:

```bash
npm run dev:extension:firefox
```

## Build

```bash
npm run build:extension
```

For Firefox:

```bash
npm run build:extension:firefox
```

## Tests and checks

```bash
npm run typecheck
npm run test
npm run format:check
```

## Environment

No extension environment variables are required right now.

## Coordinate parsing

Parsing and conversion lives in `packages/core/src/parseUniversal/`.
The entry point is `packages/core/src/parseUniversal/index.ts`.
GeoJSON input supports `Point` and `Feature<Point>` objects.
Lat/lon format taxonomy and distinct packed formats are documented in
`packages/core/src/parseUniversal/format-taxonomy.md`.

## Project structure

- `apps/extension/src/entrypoints/popup/` extension popup entry
- `apps/extension/src/router/views/` main UI views
- `apps/extension/src/components/` UI components
- `apps/extension/src/utils/storage.ts` typed storage items
- `packages/core/src/parseUniversal/` coordinate parsing and conversions

## Useful scripts

- `npm run dev:extension` development (Brave)
- `npm run dev:extension:firefox` development (Firefox)
- `npm run build:extension` production build
- `npm run build:extension:firefox` production build (Firefox)
- `npm run test` unit tests (Vitest)
- `npm run typecheck` TypeScript checks
