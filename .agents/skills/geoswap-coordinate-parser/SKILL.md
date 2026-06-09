---
name: geoswap-coordinate-parser
description: Use when implementing, testing, reviewing, or debugging GeoSwap universal coordinate parsing and conversion in packages/core/src/parseUniversal, or the extension submit-time parsing flow in apps/extension/src/components/coordinateForm. Covers supported coordinate formats, parser invariants, ambiguity behavior, precision options, and required tests.
---

# GeoSwap Coordinate Parser

Use this skill for parser work in `packages/core/src/parseUniversal/` and for
extension flows that submit or display parser results.

Do not load this skill for unrelated UI, routing, marketing, or general React
work.

## Workflow

1. Read `AGENTS.md` first for repo-wide rules and commands.
2. Inspect the current implementation before changing behavior:
   - `packages/core/src/parseUniversal/index.ts`
   - `packages/core/src/parseUniversal/types.ts`
   - `packages/core/src/parseUniversal/parsers/detectFormat.ts`
   - relevant parser/converter files under `parsers/` and `converters/`
3. For format-specific rules and examples, read
   `references/coordinate-formats.md`.
4. For result shape, error handling, ambiguity, detection order, precision, and
   testing expectations, read `references/parser-contract.md`.
5. Add or update focused Vitest coverage before claiming parser behavior is
   fixed.

## Parser Invariants

- `parseUniversal()` is the active parser entrypoint.
- Return structured error objects; do not let invalid user input throw through
  app code.
- Keep parsing submit-driven in the extension. Typing may update a format hint,
  but result data should come from `parseSubmittedCoordinates()`.
- Preserve both interpretations for geometrically ambiguous plain DD inputs.
- GeoJSON and WKT use longitude/latitude order by spec.
- UTM, MGRS, and USNG are 2D grid formats; altitude input is invalid for them.
- Keep the parser lightweight enough for browser-extension use. Do not add
  parser dependencies without checking bundle impact and existing utilities.
- Keep parser modules narrow and composable. Prefer updating the relevant
  parser/converter over adding broad dispatch logic.

## Validation

Run the narrowest useful tests first, then the repo-level validation required
by the task. Common commands:

- `npm --workspace @geoswap/core run test`
- `npm --workspace @geoswap/core run typecheck`
- `npm test`
- `npm run typecheck`
- `npm run format:check`

If `node` or `npm` is missing in the Codex sandbox, use the same commands
through `mise exec --`.
