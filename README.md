# GeoSwap

GeoSwap is a browser extension that validates and visualizes geographic
coordinates. It parses many coordinate formats, shows both possible
interpretations when the order is ambiguous, and converts results to other
formats for easy reuse.

## Quick start

```bash
npm install
npm run dev
```

For Firefox:

```bash
npm run dev:firefox
```

## Build

```bash
npm run build
```

For Firefox:

```bash
npm run build:firefox
```

## Tests and checks

```bash
npm run typecheck
npm run test
npm run format:check
```

## Environment

Create a `.env` file if you need Supabase features:

```bash
WXT_SUPABASE_URL=<your-supabase-project-url>
WXT_SUPABASE_KEY=<your-supabase-anon-key>
```

## Coordinate parsing

Parsing and conversion lives in `src/utils/parseUniversal/`.
The entry point is `src/utils/parseUniversal/index.ts`.
GeoJSON input supports `Point` and `Feature<Point>` objects.
Lat/lon format taxonomy and distinct packed formats are documented in
`src/utils/parseUniversal/format-taxonomy.md`.

## Project structure

- `src/entrypoints/popup/` extension popup entry
- `src/router/views/` main UI views
- `src/components/` UI components
- `src/utils/parseUniversal/` coordinate parsing and conversions
- `src/utils/storage.ts` typed storage items

## Useful scripts

- `npm run dev` development (Brave)
- `npm run dev:firefox` development (Firefox)
- `npm run build` production build
- `npm run build:firefox` production build (Firefox)
- `npm run test` unit tests (Vitest)
- `npm run typecheck` TypeScript checks
