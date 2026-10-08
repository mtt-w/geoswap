# Bulk Conversion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A signed-in pro user uploads a CSV or GeoJSON file of coordinates on `/bulk` and downloads it converted to every format they picked, with their original columns intact.

**Architecture:** Conversion runs server-side in the Cloudflare Worker behind a tier check, synchronously, capped at 10,000 input rows. Pure logic (`parseInput`, `convertRows`, `serialize`) is separated from Worker plumbing so it unit-tests without mocking a request; the route file only does auth, limits, and response shaping.

**Tech Stack:** React Router 7 framework mode on Cloudflare Workers, Drizzle + PlanetScale Postgres via Hyperdrive, better-auth, Chakra UI v3, papaparse, `@turf/helpers` + `@turf/invariant`, Vitest.

**Spec:** `docs/superpowers/specs/2026-07-28-bulk-conversion-design.md`

> **Post-implementation revision (2026-07-29):** The design spec is the current
> behavioral contract and supersedes the original code snapshots below where
> they differ. CSV exports use compact format abbreviations plus dedicated
> decimal `latitude` and `longitude` columns, row status is only `ok` or
> `error`, Both mode retains invalid interpretations as error rows, and CSV
> mapping supports either one coordinate column or separate decimal latitude /
> longitude / optional altitude columns. DD, DMS, DDM, Packed DDM, and Packed
> DMS also have independent inline output-order checkboxes nested inside
> extension-style switch cards. Cards use a grouped two-column layout. Both
> children default to checked; the switch stays on while either child is
> selected, neither child turns it off, and turning it on enables both. Nested
> children remain visible but disabled while the switch is off. The generated
> fields are explicitly named
> `Format - Latitude, Longitude` and `Format - Longitude, Latitude`; formats
> without a pair order retain one abbreviated field. The API represents these
> as flat format tokens such as `DD_YX`, `DD_XY`, and `MGRS`; there is no
> separate output-order map. Bulk options also require the extension-compatible
> `precision` preset (`low`, `medium`, or `high`) and a `padDecimals` boolean;
> the preset definitions are shared from `@geoswap/core`.

## Global Constraints

- Row cap: **10,000 input rows**. File size cap: **10MB**.
- Tier ordering is `free` (0) < `pro` (1) < `team` (2). Bulk gates on `pro`. Unknown/null/malformed tier values rank `-1` and are **denied** — fail closed.
- All API errors use the shape `{ error: { code, message, ...detail } }`.
- Migrations must be additive and backward-compatible with the deployed Worker (the CI migrate step runs before deploy).
- Web tests live at `apps/web/app/**/*.test.ts` — that glob is already the vitest include; no config changes.
- Run `npm run format` before committing; the import-sort rule rewrites touched files.
- Do NOT enable the `web-auth` feature flag in production as part of this work. `/bulk` is reachable locally and on preview deploys only.
- Never add a Claude co-author trailer to commits.

---

## File Structure

| File                                      | Responsibility                                                |
| ----------------------------------------- | ------------------------------------------------------------- |
| `packages/db/src/auth.ts`                 | Modify: add `tier` column to the `user` table.                |
| `packages/db/migrations/`                 | New generated migration adding `tier`.                        |
| `apps/web/app/lib/auth.server.ts`         | Modify: `user.additionalFields.tier`, add `bearer()` plugin.  |
| `apps/web/app/lib/entitlements.server.ts` | Create: `Tier`, `hasTier`, `requireUser`, `requireTier`.      |
| `apps/web/app/lib/bulk/types.ts`          | Create: shared types + `BulkError`.                           |
| `apps/web/app/lib/bulk/parseInput.ts`     | Create: file text → `{ headers, rows }`.                      |
| `apps/web/app/lib/bulk/convertRows.ts`    | Create: input rows → output rows.                             |
| `apps/web/app/lib/bulk/serialize.ts`      | Create: output rows → CSV string / GeoJSON FeatureCollection. |
| `apps/web/app/lib/cors.server.ts`         | Create: `withCors`.                                           |
| `apps/web/app/api/convert/bulk.ts`        | Create: the resource route.                                   |
| `apps/web/app/views/bulk.tsx`             | Create: the upload UI.                                        |
| `apps/web/app/routes.ts`                  | Modify: register `/bulk` and `/api/convert/bulk`.             |
| `apps/web/workers/app.ts`                 | Modify: CORS preflight for the bulk endpoint.                 |

A `types.ts` shared by the three bulk modules is an addition to the spec's module table — it exists so the three modules can share `OutputRow` without importing each other.

---

### Task 1: Tier entitlement

**Files:**

- Modify: `packages/db/src/auth.ts:3-14` (the `user` table)
- Modify: `apps/web/app/lib/auth.server.ts:42-70`
- Create: `apps/web/app/lib/entitlements.server.ts`
- Test: `apps/web/app/lib/entitlements.server.test.ts`

**Interfaces:**

- Consumes: `getSession(request, env)` from `app/lib/session.server.ts`, which returns `{ user, session } | null`.
- Produces: `type Tier = 'free' | 'pro' | 'team'`; `hasTier(userTier: string | null | undefined, min: Tier): boolean`; `requireUser(request, env): Promise<SessionUser>`; `requireTier(request, env, min: Tier): Promise<SessionUser>`. `SessionUser` is `{ id: string; email: string; name: string; tier: string }`.

- [ ] **Step 1: Write the failing test**

Create `apps/web/app/lib/entitlements.server.test.ts`:

```ts
import { describe, expect, it } from 'vitest'

import { hasTier } from './entitlements.server'

describe('hasTier', () => {
  it('allows an exact tier match', () => {
    expect(hasTier('pro', 'pro')).toBe(true)
  })

  it('allows a higher tier through a lower gate', () => {
    expect(hasTier('team', 'pro')).toBe(true)
  })

  it('denies a lower tier at a higher gate', () => {
    expect(hasTier('free', 'pro')).toBe(false)
  })

  it('denies unknown, null, and undefined tiers', () => {
    expect(hasTier('enterprise', 'pro')).toBe(false)
    expect(hasTier(null, 'pro')).toBe(false)
    expect(hasTier(undefined, 'pro')).toBe(false)
    expect(hasTier('', 'pro')).toBe(false)
  })

  it('denies prototype keys rather than resolving them', () => {
    expect(hasTier('constructor', 'free')).toBe(false)
    expect(hasTier('toString', 'free')).toBe(false)
  })

  it('lets everyone through a free gate', () => {
    expect(hasTier('free', 'free')).toBe(true)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm --workspace @geoswap/web test -- entitlements`
Expected: FAIL — cannot find module `./entitlements.server`

- [ ] **Step 3: Write the entitlements module**

Create `apps/web/app/lib/entitlements.server.ts`:

```ts
import { getSession } from './session.server'

const tierRank = { free: 0, pro: 1, team: 2 } as const

export type Tier = keyof typeof tierRank

export interface SessionUser {
  id: string
  email: string
  name: string
  tier: string
}

// Fails closed: anything not in tierRank ranks -1 and is denied. Object.hasOwn
// keeps inherited keys like "constructor" from resolving to a real rank.
export function hasTier(
  userTier: string | null | undefined,
  min: Tier
): boolean {
  const rank =
    typeof userTier === 'string' && Object.hasOwn(tierRank, userTier)
      ? tierRank[userTier as Tier]
      : -1

  return rank >= tierRank[min]
}

function errorResponse(
  status: number,
  code: string,
  message: string,
  detail: Record<string, unknown> = {}
) {
  return Response.json({ error: { code, message, ...detail } }, { status })
}

export async function requireUser(request: Request, env: Env) {
  const session = await getSession(request, env)

  if (!session) {
    throw errorResponse(401, 'unauthenticated', 'Sign in to continue.')
  }

  return session.user as unknown as SessionUser
}

export async function requireTier(request: Request, env: Env, min: Tier) {
  const user = await requireUser(request, env)

  if (!hasTier(user.tier, min)) {
    throw errorResponse(
      403,
      'tier_required',
      `This feature requires the ${min} plan.`,
      { required: min, current: user.tier ?? 'free' }
    )
  }

  return user
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm --workspace @geoswap/web test -- entitlements`
Expected: PASS (6 tests)

- [ ] **Step 5: Add the `tier` column to the Drizzle schema**

In `packages/db/src/auth.ts`, add to the `user` table definition, after `image`:

```ts
  tier: text('tier').default('free').notNull(),
```

- [ ] **Step 6: Declare the field to better-auth and enable bearer tokens**

In `apps/web/app/lib/auth.server.ts`, add the import:

```ts
import { bearer, oAuthProxy } from 'better-auth/plugins'
```

Add a `user` block to the `betterAuth({...})` config, next to `emailAndPassword`:

```ts
    user: {
      additionalFields: {
        // input: false — the tier must never be settable from a signup payload.
        tier: { type: 'string', defaultValue: 'free', input: false }
      }
    },
```

Replace the existing `plugins:` property with:

```ts
plugins: [
  // bearer() lets the bulk endpoint accept Authorization: Bearer as well as
  // the session cookie, so the extension can call it once its auth flow exists.
  bearer(),
  ...(shouldUseOAuthProxy(env.BETTER_AUTH_URL)
    ? [
        oAuthProxy({
          productionURL: 'https://geoswap.io',
          secret: env.OAUTH_PROXY_SECRET
        })
      ]
    : [])
]
```

- [ ] **Step 7: Generate and apply the migration**

Run:

```bash
npm run db:up
npm run db:generate
npm run db:migrate
```

Expected: a new file under `packages/db/migrations/` containing `ADD COLUMN "tier" text DEFAULT 'free' NOT NULL`. Confirm it is additive — no `DROP`, no `NOT NULL` without a default.

- [ ] **Step 8: Verify the whole suite and typecheck**

Run: `npm run typecheck && npm test`
Expected: PASS

- [ ] **Step 9: Commit**

```bash
npm run format
git add packages/db apps/web/app/lib/auth.server.ts apps/web/app/lib/entitlements.server.ts apps/web/app/lib/entitlements.server.test.ts
git commit -m "feat(web): add ordered user tier entitlement

Adds a tier column (free < pro < team) with hasTier/requireTier helpers that
fail closed on unknown values, plus the bearer plugin so the upcoming bulk
endpoint can accept tokens as well as cookies."
```

---

### Task 2: Bulk input parsing

**Files:**

- Create: `apps/web/app/lib/bulk/types.ts`
- Create: `apps/web/app/lib/bulk/parseInput.ts`
- Test: `apps/web/app/lib/bulk/parseInput.test.ts`
- Modify: `apps/web/package.json` (add `papaparse`, `@turf/helpers`, `@turf/invariant`)

**Interfaces:**

- Produces: `OrderMode`, `RowStatus`, `Interpretation`, `InputRow`, `ParsedInput`, `OutputRow`, `BulkError` (all from `types.ts`); `parseInput(text: string, options: ParseInputOptions): ParsedInput`.

- [ ] **Step 1: Install dependencies**

Run:

```bash
npm --workspace @geoswap/web install papaparse @turf/helpers @turf/invariant
npm --workspace @geoswap/web install -D @types/papaparse
```

- [ ] **Step 2: Write the shared types**

Create `apps/web/app/lib/bulk/types.ts`:

```ts
export type OrderMode = 'yx' | 'xy' | 'both'
export type OutputFormat = 'csv' | 'geojson'
export type RowStatus = 'ok' | 'error'
export type Interpretation = 'yx' | 'xy' | 'n/a'

export interface InputRow {
  /** Every original column, verbatim, keyed by header. */
  original: Record<string, string>
  /** The text handed to parseUniversal. */
  coordinate: string
}

export interface ParsedInput {
  headers: string[]
  rows: InputRow[]
}

export interface OutputRow {
  original: Record<string, string>
  interpretation: Interpretation
  status: RowStatus
  error: string
  /** Format abbreviation (DD, MGRS, …) → formatted value. */
  formats: Record<string, string>
  /** Present unless status is 'error'; drives GeoJSON geometry. */
  decimal?: { lat: number; lng: number }
}

/** Carries the HTTP status and error code the route should surface. */
export class BulkError extends Error {
  constructor(
    public code: string,
    message: string,
    public status: number,
    public detail: Record<string, unknown> = {}
  ) {
    super(message)
    this.name = 'BulkError'
  }
}
```

- [ ] **Step 3: Write the failing test**

Create `apps/web/app/lib/bulk/parseInput.test.ts`:

```ts
import { describe, expect, it } from 'vitest'

import { parseInput } from './parseInput'
import { BulkError } from './types'

const csv = (body: string) =>
  parseInput(body, { fileType: 'csv', coordinateColumn: 'location' })

describe('parseInput — CSV', () => {
  it('reads the named coordinate column and keeps the other columns', () => {
    const result = csv('name,location\nGiza,29.9792 31.1342\n')

    expect(result.headers).toEqual(['name', 'location'])
    expect(result.rows).toEqual([
      {
        original: { name: 'Giza', location: '29.9792 31.1342' },
        coordinate: '29.9792 31.1342'
      }
    ])
  })

  it('handles quoted fields containing commas', () => {
    const result = csv('name,location\n"Giza, Egypt",29.9792 31.1342\n')

    expect(result.rows[0].original.name).toBe('Giza, Egypt')
  })

  it('handles CRLF line endings and a UTF-8 BOM', () => {
    const result = csv('﻿name,location\r\nGiza,29.9792 31.1342\r\n')

    expect(result.headers).toEqual(['name', 'location'])
    expect(result.rows).toHaveLength(1)
    expect(result.rows[0].original.name).toBe('Giza')
  })

  it('auto-detects a semicolon delimiter', () => {
    const result = csv('name;location\nGiza;29.9792 31.1342\n')

    expect(result.rows[0].coordinate).toBe('29.9792 31.1342')
  })

  it('throws column_not_found when the coordinate column is absent', () => {
    expect(() => csv('name,place\nGiza,Egypt\n')).toThrow(BulkError)
    expect(() => csv('name,place\nGiza,Egypt\n')).toThrow(/column_not_found/)
  })

  it('throws empty_file when there are no data rows', () => {
    expect(() => csv('name,location\n')).toThrow(/empty_file/)
  })
})

describe('parseInput — GeoJSON', () => {
  const geojson = (body: string) => parseInput(body, { fileType: 'geojson' })

  it('reads geometry and flattens properties into original columns', () => {
    const result = geojson(
      JSON.stringify({
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            geometry: { type: 'Point', coordinates: [31.1342, 29.9792] },
            properties: { name: 'Giza', site_id: 'A-1' }
          }
        ]
      })
    )

    expect(result.headers).toEqual(['name', 'site_id'])
    expect(result.rows[0].original).toEqual({ name: 'Giza', site_id: 'A-1' })
    // lat lng order, which is what parseUniversal reads unambiguously.
    expect(result.rows[0].coordinate).toBe('29.9792, 31.1342')
  })

  it('throws empty_file for a FeatureCollection with no features', () => {
    expect(() =>
      geojson(JSON.stringify({ type: 'FeatureCollection', features: [] }))
    ).toThrow(/empty_file/)
  })

  it('throws invalid_geojson for malformed JSON', () => {
    expect(() => geojson('{ not json')).toThrow(/invalid_geojson/)
  })

  it('throws invalid_geojson when a feature has no point geometry', () => {
    expect(() =>
      geojson(
        JSON.stringify({
          type: 'FeatureCollection',
          features: [
            { type: 'Feature', geometry: null, properties: { name: 'Giza' } }
          ]
        })
      )
    ).toThrow(/invalid_geojson/)
  })
})
```

- [ ] **Step 4: Run test to verify it fails**

Run: `npm --workspace @geoswap/web test -- parseInput`
Expected: FAIL — cannot find module `./parseInput`

- [ ] **Step 5: Implement parseInput**

Create `apps/web/app/lib/bulk/parseInput.ts`:

```ts
import { getCoord } from '@turf/invariant'
import Papa from 'papaparse'

import { BulkError, type InputRow, type ParsedInput } from './types'

export interface ParseInputOptions {
  fileType: 'csv' | 'geojson'
  /** Required for CSV; ignored for GeoJSON, where geometry is the coordinate. */
  coordinateColumn?: string
}

function parseCsv(text: string, coordinateColumn: string): ParsedInput {
  const parsed = Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: true,
    // Empty string keeps papaparse's delimiter auto-detection on.
    delimiter: '',
    transformHeader: (header) => header.trim()
  })

  const headers = parsed.meta.fields ?? []

  if (!headers.includes(coordinateColumn)) {
    throw new BulkError(
      'column_not_found',
      `No column named "${coordinateColumn}" in the uploaded file.`,
      422,
      { column: coordinateColumn, headers }
    )
  }

  const rows: InputRow[] = parsed.data.map((record) => ({
    original: Object.fromEntries(
      headers.map((header) => [header, record[header] ?? ''])
    ),
    coordinate: (record[coordinateColumn] ?? '').trim()
  }))

  if (rows.length === 0) {
    throw new BulkError(
      'empty_file',
      'The uploaded file has no data rows.',
      422
    )
  }

  return { headers, rows }
}

function parseGeoJson(text: string): ParsedInput {
  let collection: unknown

  try {
    collection = JSON.parse(text)
  } catch {
    throw new BulkError('invalid_geojson', 'The file is not valid JSON.', 422)
  }

  const features =
    typeof collection === 'object' &&
    collection !== null &&
    Array.isArray((collection as { features?: unknown }).features)
      ? ((collection as { features: unknown[] }).features as Record<
          string,
          unknown
        >[])
      : null

  if (!features) {
    throw new BulkError(
      'invalid_geojson',
      'Expected a GeoJSON FeatureCollection.',
      422
    )
  }

  if (features.length === 0) {
    throw new BulkError(
      'empty_file',
      'The FeatureCollection has no features.',
      422
    )
  }

  const headers: string[] = []
  const rows: InputRow[] = features.map((feature, index) => {
    let coordinates: number[]

    try {
      coordinates = getCoord(feature as never)
    } catch {
      throw new BulkError(
        'invalid_geojson',
        `Feature ${index + 1} has no usable point geometry.`,
        422
      )
    }

    const properties = (feature.properties ?? {}) as Record<string, unknown>
    const original: Record<string, string> = {}

    for (const [key, value] of Object.entries(properties)) {
      if (!headers.includes(key)) headers.push(key)
      original[key] = value === null || value === undefined ? '' : String(value)
    }

    const [lng, lat] = coordinates

    return { original, coordinate: `${lat}, ${lng}` }
  })

  // Features may carry different property sets; backfill so every row has every column.
  for (const row of rows) {
    for (const header of headers) {
      row.original[header] ??= ''
    }
  }

  return { headers, rows }
}

export function parseInput(
  text: string,
  options: ParseInputOptions
): ParsedInput {
  if (options.fileType === 'geojson') {
    return parseGeoJson(text)
  }

  if (!options.coordinateColumn) {
    throw new BulkError(
      'column_not_found',
      'No coordinate column was selected.',
      422
    )
  }

  return parseCsv(text, options.coordinateColumn)
}
```

- [ ] **Step 6: Run test to verify it passes**

Run: `npm --workspace @geoswap/web test -- parseInput`
Expected: PASS (10 tests)

- [ ] **Step 7: Commit**

```bash
npm run format
git add apps/web/package.json package-lock.json apps/web/app/lib/bulk/
git commit -m "feat(web): parse bulk CSV and GeoJSON uploads

Adds parseInput with papaparse for CSV (quoted fields, CRLF, BOM, delimiter
detection) and turf getCoord for GeoJSON, plus the shared bulk types."
```

---

### Task 3: Row conversion

**Files:**

- Create: `apps/web/app/lib/bulk/convertRows.ts`
- Test: `apps/web/app/lib/bulk/convertRows.test.ts`

**Interfaces:**

- Consumes: `ParsedInput`, `InputRow`, `OutputRow`, `OrderMode` from `./types`; `parseUniversal` and `buildConversionRows` from `@geoswap/core`.
- Produces: `convertRows(input: ParsedInput, options: { order: OrderMode; formats: string[] }): OutputRow[]`; `allFormatAbbrs: string[]`.

Background the implementer needs: `parseUniversal(text)` returns one of three shapes — `{ error: { code, message } }`, an `AmbiguousResult` with `interpretations: [{ order: 'lat,lng' } & ConversionOutput, { order: 'lng,lat' } & ConversionOutput]`, or a plain `ConversionOutput` (which may carry `order?: 'lat,lng' | 'lng,lat'`). `buildConversionRows(output)` returns `{ label, abbr, value }[]` with these 16 abbrs in this order: `DD, DMS, DDM, UTM, MGRS, USNG, PLUS, ECEF, GRID, GEO, GARS, GEOREF, PDDM, PDMS, WKT, JSON`.

- [ ] **Step 1: Write the failing test**

Create `apps/web/app/lib/bulk/convertRows.test.ts`:

```ts
import { describe, expect, it } from 'vitest'

import { allFormatAbbrs, convertRows } from './convertRows'
import type { ParsedInput } from './types'

const input = (...coordinates: string[]): ParsedInput => ({
  headers: ['name', 'location'],
  rows: coordinates.map((coordinate, index) => ({
    original: { name: `row-${index}`, location: coordinate },
    coordinate
  }))
})

// A bare decimal pair where both readings are in range — order is ambiguous.
const ambiguous = '29.9792 31.1342'
// MGRS has no order concept at all.
const unambiguous = '36R UU 17190 15540'

describe('convertRows', () => {
  it('marks a selected ambiguous row ok and honours the yx choice', () => {
    const [row] = convertRows(input(ambiguous), {
      order: 'yx',
      formats: ['DD']
    })

    expect(row.status).toBe('ok')
    expect(row.interpretation).toBe('yx')
    expect(row.decimal?.lat).toBeCloseTo(29.9792, 4)
    expect(row.decimal?.lng).toBeCloseTo(31.1342, 4)
  })

  it('flips the reading for the xy choice', () => {
    const [row] = convertRows(input(ambiguous), {
      order: 'xy',
      formats: ['DD']
    })

    expect(row.interpretation).toBe('xy')
    expect(row.decimal?.lat).toBeCloseTo(31.1342, 4)
    expect(row.decimal?.lng).toBeCloseTo(29.9792, 4)
  })

  it('emits both readings in both mode, each marked ok', () => {
    const rows = convertRows(input(ambiguous), {
      order: 'both',
      formats: ['DD']
    })

    expect(rows).toHaveLength(2)
    expect(rows.map((row) => row.interpretation)).toEqual(['yx', 'xy'])
    expect(rows.every((row) => row.status === 'ok')).toBe(true)
  })

  it('emits a single n/a row for an unambiguous format even in both mode', () => {
    const rows = convertRows(input(unambiguous), {
      order: 'both',
      formats: ['DD']
    })

    expect(rows).toHaveLength(1)
    expect(rows[0].status).toBe('ok')
    expect(rows[0].interpretation).toBe('n/a')
  })

  it('records a failed row without dropping it or its columns', () => {
    const rows = convertRows(input('not-a-coordinate'), {
      order: 'yx',
      formats: ['DD']
    })

    expect(rows).toHaveLength(1)
    expect(rows[0].status).toBe('error')
    expect(rows[0].error).toBe('INVALID_FORMAT')
    expect(rows[0].original.name).toBe('row-0')
    expect(rows[0].formats).toEqual({})
    expect(rows[0].decimal).toBeUndefined()
  })

  it('returns only the requested formats', () => {
    const [row] = convertRows(input(ambiguous), {
      order: 'yx',
      formats: ['MGRS', 'DD']
    })

    expect(Object.keys(row.formats).sort()).toEqual(['DD', 'MGRS'])
  })

  it('exposes all 16 format abbreviations', () => {
    expect(allFormatAbbrs).toHaveLength(16)
    expect(allFormatAbbrs).toContain('DD')
    expect(allFormatAbbrs).toContain('JSON')
  })

  it('keeps one output row per input row when nothing is ambiguous', () => {
    const rows = convertRows(input(unambiguous, unambiguous), {
      order: 'yx',
      formats: ['DD']
    })

    expect(rows).toHaveLength(2)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm --workspace @geoswap/web test -- convertRows`
Expected: FAIL — cannot find module `./convertRows`

- [ ] **Step 3: Implement convertRows**

Create `apps/web/app/lib/bulk/convertRows.ts`:

```ts
import { buildConversionRows, parseUniversal } from '@geoswap/core'
import type { ConversionOutput } from '@geoswap/core'

import type {
  InputRow,
  Interpretation,
  OrderMode,
  OutputRow,
  ParsedInput
} from './types'

// Derived from a real parse rather than a hand-written literal, so the list
// cannot drift from what buildConversionRows actually emits. Latitude 51.5 with
// longitude 120.5 is unambiguous: the swapped reading needs a latitude of 120.5,
// which is out of range, so the parser returns a single ConversionOutput.
const formatProbe = parseUniversal('51.5, 120.5')

/** The 16 abbreviations buildConversionRows emits, in its own order. */
export const allFormatAbbrs =
  'error' in formatProbe || 'interpretations' in formatProbe
    ? []
    : buildConversionRows(formatProbe).map((row) => row.abbr)

function formatsFor(output: ConversionOutput, wanted: string[]) {
  const selected = new Set(wanted)
  const formats: Record<string, string> = {}

  for (const row of buildConversionRows(output)) {
    if (selected.has(row.abbr)) formats[row.abbr] = row.value
  }

  return formats
}

function toRow(
  input: InputRow,
  output: ConversionOutput,
  interpretation: Interpretation,
  status: OutputRow['status'],
  formats: string[]
): OutputRow {
  return {
    original: input.original,
    interpretation,
    status,
    error: '',
    formats: formatsFor(output, formats),
    decimal: { lat: output.decimal.lat, lng: output.decimal.lng }
  }
}

const interpretationForOrder = (
  order: ConversionOutput['order']
): Interpretation =>
  order === 'lat,lng' ? 'yx' : order === 'lng,lat' ? 'xy' : 'n/a'

export function convertRows(
  input: ParsedInput,
  options: { order: OrderMode; formats: string[] }
): OutputRow[] {
  const rows: OutputRow[] = []

  for (const row of input.rows) {
    const result = parseUniversal(row.coordinate)

    if ('error' in result) {
      rows.push({
        original: row.original,
        interpretation: 'n/a',
        status: 'error',
        error: result.error.code,
        formats: {}
      })
      continue
    }

    if ('interpretations' in result) {
      const [latLng, lngLat] = result.interpretations

      if (options.order === 'both') {
        // Both readings are stated explicitly, so nothing is assumed.
        rows.push(toRow(row, latLng, 'yx', 'ok', options.formats))
        rows.push(toRow(row, lngLat, 'xy', 'ok', options.formats))
        continue
      }

      const chosen = options.order === 'yx' ? latLng : lngLat
      const interpretation = options.order === 'yx' ? 'yx' : 'xy'

      rows.push(toRow(row, chosen, interpretation, 'ok', options.formats))
      continue
    }

    // Unambiguous: one true reading, so both mode still emits a single row.
    rows.push(
      toRow(
        row,
        result,
        interpretationForOrder(result.order),
        'ok',
        options.formats
      )
    )
  }

  return rows
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm --workspace @geoswap/web test -- convertRows`
Expected: PASS (8 tests)

If `allFormatAbbrs` throws while building its probe output, the `ConversionOutput` literal is missing a field the real type requires — read `packages/core/src/parseUniversal/types.ts` and add it rather than loosening the cast.

- [ ] **Step 5: Commit**

```bash
npm run format
git add apps/web/app/lib/bulk/convertRows.ts apps/web/app/lib/bulk/convertRows.test.ts
git commit -m "feat(web): convert bulk rows with order-mode handling

Ambiguous rows honour the file-level order (or emit both readings), unambiguous
rows stay single, and failed rows survive with their original columns."
```

---

### Task 4: Serialization

**Files:**

- Create: `apps/web/app/lib/bulk/serialize.ts`
- Test: `apps/web/app/lib/bulk/serialize.test.ts`

**Interfaces:**

- Consumes: `OutputRow` from `./types`.
- Produces: `toCsv(rows: OutputRow[], headers: string[], formats: string[]): string`; `toGeoJson(rows: OutputRow[], formats: string[]): FeatureCollection`; `uniqueColumnName(base: string, taken: string[]): string`.

- [ ] **Step 1: Write the failing test**

Create `apps/web/app/lib/bulk/serialize.test.ts`:

```ts
import { describe, expect, it } from 'vitest'

import { toCsv, toGeoJson, uniqueColumnName } from './serialize'
import type { OutputRow } from './types'

const okRow: OutputRow = {
  original: { name: 'Giza', location: '29.9792 31.1342' },
  interpretation: 'yx',
  status: 'ok',
  error: '',
  formats: { DD: '29.979200, 31.134200' },
  decimal: { lat: 29.9792, lng: 31.1342 }
}

const errorRow: OutputRow = {
  original: { name: 'Bad', location: 'nope' },
  interpretation: 'n/a',
  status: 'error',
  error: 'INVALID_FORMAT',
  formats: {}
}

describe('uniqueColumnName', () => {
  it('returns the base name when it is free', () => {
    expect(uniqueColumnName('status', ['name'])).toBe('status')
  })

  it('suffixes on collision', () => {
    expect(uniqueColumnName('status', ['status'])).toBe('status_1')
    expect(uniqueColumnName('status', ['status', 'status_1'])).toBe('status_2')
  })
})

describe('toCsv', () => {
  it('writes original columns then the generated ones', () => {
    const csv = toCsv([okRow], ['name', 'location'], ['DD'])
    const [header] = csv.split('\n')

    expect(header).toBe('name,location,interpretation,status,error,DD')
  })

  it('quotes values containing commas and quotes', () => {
    const row: OutputRow = {
      ...okRow,
      original: { name: 'Giza, Egypt', location: 'he said "hi"' }
    }
    const csv = toCsv([row], ['name', 'location'], ['DD'])

    expect(csv).toContain('"Giza, Egypt"')
    expect(csv).toContain('"he said ""hi"""')
  })

  it('leaves format cells empty on error rows without dropping the row', () => {
    const csv = toCsv([errorRow], ['name', 'location'], ['DD'])
    const lines = csv.trim().split('\n')

    expect(lines).toHaveLength(2)
    expect(lines[1]).toBe('Bad,nope,n/a,error,INVALID_FORMAT,')
  })

  it('renames a generated column that collides with a user column', () => {
    const row: OutputRow = {
      ...okRow,
      original: { name: 'Giza', status: 'existing' }
    }
    const csv = toCsv([row], ['name', 'status'], ['DD'])
    const [header, first] = csv.trim().split('\n')

    expect(header).toBe('name,status,interpretation,status_1,error,DD')
    // The user's own status value survives.
    expect(first).toBe('Giza,existing,yx,ok,,"29.979200, 31.134200"')
  })
})

describe('toGeoJson', () => {
  it('builds point features with formats and metadata as properties', () => {
    const collection = toGeoJson([okRow], ['DD'])

    expect(collection.type).toBe('FeatureCollection')
    expect(collection.features).toHaveLength(1)
    expect(collection.features[0].geometry).toEqual({
      type: 'Point',
      coordinates: [31.1342, 29.9792]
    })
    expect(collection.features[0].properties).toMatchObject({
      name: 'Giza',
      interpretation: 'yx',
      status: 'ok',
      DD: '29.979200, 31.134200'
    })
  })

  it('keeps error rows as null-geometry features so nothing is lost', () => {
    const collection = toGeoJson([errorRow], ['DD'])

    expect(collection.features).toHaveLength(1)
    expect(collection.features[0].geometry).toBeNull()
    expect(collection.features[0].properties).toMatchObject({
      status: 'error',
      error: 'INVALID_FORMAT'
    })
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm --workspace @geoswap/web test -- serialize`
Expected: FAIL — cannot find module `./serialize`

- [ ] **Step 3: Implement serialize**

Create `apps/web/app/lib/bulk/serialize.ts`:

```ts
import { featureCollection, point } from '@turf/helpers'
import type { Feature, FeatureCollection, Point } from 'geojson'
import Papa from 'papaparse'

import type { OutputRow } from './types'

/** Suffixes a generated column name that would shadow a user's own column. */
export function uniqueColumnName(base: string, taken: string[]): string {
  if (!taken.includes(base)) return base

  let suffix = 1
  while (taken.includes(`${base}_${suffix}`)) suffix++

  return `${base}_${suffix}`
}

function generatedColumnNames(headers: string[], formats: string[]) {
  const taken = [...headers]
  const names: Record<string, string> = {}

  for (const base of ['interpretation', 'status', 'error', ...formats]) {
    const name = uniqueColumnName(base, taken)
    names[base] = name
    taken.push(name)
  }

  return names
}

export function toCsv(
  rows: OutputRow[],
  headers: string[],
  formats: string[]
): string {
  const names = generatedColumnNames(headers, formats)
  const columns = [
    ...headers,
    names.interpretation,
    names.status,
    names.error,
    ...formats.map((format) => names[format])
  ]

  const records = rows.map((row) => {
    const record: Record<string, string> = {}

    for (const header of headers) record[header] = row.original[header] ?? ''

    record[names.interpretation] = row.interpretation
    record[names.status] = row.status
    record[names.error] = row.error

    for (const format of formats) {
      record[names[format]] = row.formats[format] ?? ''
    }

    return record
  })

  return Papa.unparse(records, { columns })
}

export function toGeoJson(
  rows: OutputRow[],
  formats: string[]
): FeatureCollection<Point | null> {
  const features = rows.map((row) => {
    const properties: Record<string, string> = {
      ...row.original,
      interpretation: row.interpretation,
      status: row.status,
      error: row.error
    }

    for (const format of formats) {
      properties[format] = row.formats[format] ?? ''
    }

    if (!row.decimal) {
      // Keep failed rows in the output rather than silently dropping them.
      return {
        type: 'Feature',
        geometry: null,
        properties
      } as Feature<Point | null>
    }

    return point(
      [row.decimal.lng, row.decimal.lat],
      properties
    ) as Feature<Point | null>
  })

  return featureCollection(features) as FeatureCollection<Point | null>
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm --workspace @geoswap/web test -- serialize`
Expected: PASS (8 tests)

If TypeScript cannot resolve `geojson` types, run `npm --workspace @geoswap/web install -D @types/geojson`.

- [ ] **Step 5: Commit**

```bash
npm run format
git add apps/web/app/lib/bulk/serialize.ts apps/web/app/lib/bulk/serialize.test.ts apps/web/package.json package-lock.json
git commit -m "feat(web): serialize bulk results to CSV and GeoJSON

Generated columns are renamed on collision so a user column named status is
never overwritten, and failed rows survive as empty cells / null geometry."
```

---

### Task 5: The API route

**Files:**

- Create: `apps/web/app/lib/cors.server.ts`
- Create: `apps/web/app/api/convert/bulk.ts`
- Test: `apps/web/app/api/convert/bulk.test.ts`
- Modify: `apps/web/app/routes.ts`
- Modify: `apps/web/workers/app.ts`

**Interfaces:**

- Consumes: `requireTier` from `app/lib/entitlements.server.ts`; `parseInput`, `convertRows`, `toCsv`, `toGeoJson`, `BulkError` from `app/lib/bulk/`.
- Produces: `withCors(response: Response): Response`; `ROW_CAP` and `MAX_BYTES` constants exported from the route for the tests and UI to reuse.

- [ ] **Step 1: Write the CORS helper**

Create `apps/web/app/lib/cors.server.ts`:

```ts
// Access-Control-Allow-Origin: * is safe here because these endpoints authorize
// with a bearer token, never a cookie — and Firefox extensions get a random
// per-install origin, so * is the only workable value. Never apply this to the
// cookie-carrying auth routes.
const corsHeaders: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
  'Access-Control-Max-Age': '86400'
}

export function withCors(response: Response): Response {
  for (const [name, value] of Object.entries(corsHeaders)) {
    response.headers.set(name, value)
  }

  return response
}

export function corsPreflightResponse(): Response {
  return withCors(new Response(null, { status: 204 }))
}
```

- [ ] **Step 2: Write the failing route test**

Create `apps/web/app/api/convert/bulk.test.ts`:

```ts
import { describe, expect, it, vi } from 'vitest'

const getSession = vi.fn()

vi.mock('@/lib/session.server', () => ({
  getSession: (request: Request, env: Env) => getSession(request, env)
}))

const { action, MAX_BYTES, ROW_CAP } = await import('./bulk')

const context = { cloudflare: { env: {} as Env, ctx: {} as ExecutionContext } }

const uploadRequest = (body: string, output = 'csv') => {
  const form = new FormData()
  form.set('file', new File([body], 'coords.csv', { type: 'text/csv' }))
  form.set(
    'options',
    JSON.stringify({
      fileType: 'csv',
      coordinateColumn: 'location',
      order: 'yx',
      formats: ['DD']
    })
  )

  return new Request(`https://geoswap.io/api/convert/bulk?output=${output}`, {
    method: 'POST',
    body: form
  })
}

const run = (request: Request) =>
  action({ request, context, params: {} } as never)

describe('POST /api/convert/bulk', () => {
  it('rejects an anonymous request with 401', async () => {
    getSession.mockResolvedValueOnce(null)

    const response = await run(
      uploadRequest('name,location\nGiza,29.97 31.13\n')
    )

    expect(response.status).toBe(401)
    await expect(response.json()).resolves.toMatchObject({
      error: { code: 'unauthenticated' }
    })
  })

  it('rejects a free-tier user with 403 and names the required tier', async () => {
    getSession.mockResolvedValueOnce({
      user: { id: '1', email: 'a@b.c', name: 'A', tier: 'free' }
    })

    const response = await run(
      uploadRequest('name,location\nGiza,29.97 31.13\n')
    )

    expect(response.status).toBe(403)
    await expect(response.json()).resolves.toMatchObject({
      error: { code: 'tier_required', required: 'pro', current: 'free' }
    })
  })

  it('returns a CSV attachment for a pro user', async () => {
    getSession.mockResolvedValueOnce({
      user: { id: '1', email: 'a@b.c', name: 'A', tier: 'pro' }
    })

    const response = await run(
      uploadRequest('name,location\nGiza,29.97 31.13\n')
    )

    expect(response.status).toBe(200)
    expect(response.headers.get('Content-Type')).toContain('text/csv')
    expect(response.headers.get('Content-Disposition')).toContain('attachment')
    expect(await response.text()).toContain('interpretation')
  })

  it('lets a team user through the pro gate', async () => {
    getSession.mockResolvedValueOnce({
      user: { id: '1', email: 'a@b.c', name: 'A', tier: 'team' }
    })

    const response = await run(
      uploadRequest('name,location\nGiza,29.97 31.13\n')
    )

    expect(response.status).toBe(200)
  })

  it('rejects a file over the row cap with the counts in the body', async () => {
    getSession.mockResolvedValueOnce({
      user: { id: '1', email: 'a@b.c', name: 'A', tier: 'pro' }
    })

    const rows = Array.from(
      { length: ROW_CAP + 1 },
      () => 'Giza,29.97 31.13'
    ).join('\n')
    const response = await run(uploadRequest(`name,location\n${rows}\n`))

    expect(response.status).toBe(413)
    await expect(response.json()).resolves.toMatchObject({
      error: { code: 'row_cap_exceeded', cap: ROW_CAP, rows: ROW_CAP + 1 }
    })
  })

  it('rejects an oversized file before parsing it', async () => {
    getSession.mockResolvedValueOnce({
      user: { id: '1', email: 'a@b.c', name: 'A', tier: 'pro' }
    })

    const response = await run(
      uploadRequest(`name,location\n${'x'.repeat(MAX_BYTES + 1)}\n`)
    )

    expect(response.status).toBe(413)
    await expect(response.json()).resolves.toMatchObject({
      error: { code: 'file_too_large' }
    })
  })

  it('returns GeoJSON when output=geojson', async () => {
    getSession.mockResolvedValueOnce({
      user: { id: '1', email: 'a@b.c', name: 'A', tier: 'pro' }
    })

    const response = await run(
      uploadRequest('name,location\nGiza,29.97 31.13\n', 'geojson')
    )

    expect(response.headers.get('Content-Type')).toContain(
      'application/geo+json'
    )
    await expect(response.json()).resolves.toMatchObject({
      type: 'FeatureCollection'
    })
  })

  it('surfaces a missing coordinate column as 422', async () => {
    getSession.mockResolvedValueOnce({
      user: { id: '1', email: 'a@b.c', name: 'A', tier: 'pro' }
    })

    const response = await run(uploadRequest('name,place\nGiza,Egypt\n'))

    expect(response.status).toBe(422)
    await expect(response.json()).resolves.toMatchObject({
      error: { code: 'column_not_found' }
    })
  })
})
```

- [ ] **Step 3: Run test to verify it fails**

Run: `npm --workspace @geoswap/web test -- bulk`
Expected: FAIL — cannot find module `./bulk`

- [ ] **Step 4: Implement the route**

Create `apps/web/app/api/convert/bulk.ts`:

```ts
import { convertRows } from '@/lib/bulk/convertRows'
import { parseInput } from '@/lib/bulk/parseInput'
import { toCsv, toGeoJson } from '@/lib/bulk/serialize'
import { BulkError, type OrderMode } from '@/lib/bulk/types'
import { withCors } from '@/lib/cors.server'
import { requireTier } from '@/lib/entitlements.server'

import type { Route } from './+types/bulk'

export const ROW_CAP = 10_000
export const MAX_BYTES = 10 * 1024 * 1024

interface BulkOptions {
  fileType: 'csv' | 'geojson'
  coordinateColumn?: string
  order: OrderMode
  formats: string[]
}

const errorResponse = (error: BulkError) =>
  withCors(
    Response.json(
      { error: { code: error.code, message: error.message, ...error.detail } },
      { status: error.status }
    )
  )

export async function action({ request, context }: Route.ActionArgs) {
  const env = context.cloudflare.env

  try {
    await requireTier(request, env, 'pro')
  } catch (response) {
    // requireTier throws a Response; add CORS so the extension can read it later.
    if (response instanceof Response) return withCors(response)
    throw response
  }

  // Cheap rejection before the body is buffered.
  const declaredLength = Number(request.headers.get('Content-Length') ?? '0')

  if (declaredLength > MAX_BYTES) {
    return errorResponse(
      new BulkError('file_too_large', 'Files are limited to 10MB.', 413)
    )
  }

  try {
    const form = await request.formData()
    const file = form.get('file')
    const rawOptions = form.get('options')

    if (!(file instanceof File) || typeof rawOptions !== 'string') {
      throw new BulkError(
        'invalid_request',
        'Expected a file and an options field.',
        422
      )
    }

    const text = await file.text()

    // Re-check: a chunked upload can omit Content-Length entirely.
    if (new Blob([text]).size > MAX_BYTES) {
      throw new BulkError('file_too_large', 'Files are limited to 10MB.', 413)
    }

    const options = JSON.parse(rawOptions) as BulkOptions
    const parsed = parseInput(text, {
      fileType: options.fileType,
      coordinateColumn: options.coordinateColumn
    })

    if (parsed.rows.length > ROW_CAP) {
      throw new BulkError(
        'row_cap_exceeded',
        `This file has ${parsed.rows.length.toLocaleString()} rows; the limit is ${ROW_CAP.toLocaleString()}.`,
        413,
        { cap: ROW_CAP, rows: parsed.rows.length }
      )
    }

    const rows = convertRows(parsed, {
      order: options.order,
      formats: options.formats
    })

    const wantsGeoJson =
      new URL(request.url).searchParams.get('output') === 'geojson'
    const stem = file.name.replace(/\.[^.]+$/, '') || 'coordinates'

    if (wantsGeoJson) {
      return withCors(
        Response.json(toGeoJson(rows, options.formats), {
          headers: {
            'Content-Type': 'application/geo+json',
            'Content-Disposition': `attachment; filename="${stem}-converted.geojson"`
          }
        })
      )
    }

    return withCors(
      new Response(toCsv(rows, parsed.headers, options.formats), {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="${stem}-converted.csv"`
        }
      })
    )
  } catch (error) {
    if (error instanceof BulkError) return errorResponse(error)

    return errorResponse(
      new BulkError('conversion_failed', 'Could not convert this file.', 500)
    )
  }
}
```

- [ ] **Step 5: Register the routes**

In `apps/web/app/routes.ts`, add inside the array:

```ts
  route('/bulk', 'views/bulk.tsx'),
  route('/api/convert/bulk', 'api/convert/bulk.ts'),
```

`views/bulk.tsx` does not exist until Task 6. To keep typecheck green between tasks, create a placeholder now:

```tsx
// apps/web/app/views/bulk.tsx — replaced in Task 6
export default function Bulk() {
  return null
}
```

- [ ] **Step 6: Handle the CORS preflight**

React Router does not route `OPTIONS` to an action, so preflight is answered in the Worker before the request handler. In `apps/web/workers/app.ts`, replace the `fetch` body:

```ts
  async fetch(request, env, ctx) {
    if (
      request.method === 'OPTIONS' &&
      new URL(request.url).pathname === '/api/convert/bulk'
    ) {
      return corsPreflightResponse()
    }

    return requestHandler(request, {
      cloudflare: { env, ctx }
    })
  }
```

Add the import at the top of the file:

```ts
import { corsPreflightResponse } from '../app/lib/cors.server'
```

- [ ] **Step 7: Run test to verify it passes**

Run: `npm --workspace @geoswap/web test -- bulk`
Expected: PASS (8 tests)

- [ ] **Step 8: Verify typecheck and the full suite**

Run: `npm run typecheck && npm test`
Expected: PASS

- [ ] **Step 9: Commit**

```bash
npm run format
git add apps/web/app/lib/cors.server.ts apps/web/app/api/convert/bulk.ts apps/web/app/api/convert/bulk.test.ts apps/web/app/routes.ts apps/web/app/views/bulk.tsx apps/web/workers/app.ts
git commit -m "feat(web): add pro-gated bulk conversion endpoint

POST /api/convert/bulk converts an uploaded CSV or GeoJSON behind requireTier,
capped at 10k rows and 10MB, returning CSV or GeoJSON with CORS for the
extension client that lands later."
```

---

### Task 6: The upload UI

**Files:**

- Modify: `apps/web/app/views/bulk.tsx` (replacing the Task 5 placeholder)
- Modify: `apps/web/app/views/account.tsx` (add the entry point link)

Note: `apps/web/app/views/index.ts` exports only `./home` — `login`, `signup`, and `account` are not in it, because `routes.ts` references view files directly. Do **not** add `bulk` to that barrel; there is no convention to follow.

**Interfaces:**

- Consumes: `requireTier` from `app/lib/entitlements.server.ts`; `allFormatAbbrs` from `app/lib/bulk/convertRows.ts`; `isAuthEnabled` from `app/lib/featureFlags.server.ts`.

Read `apps/web/app/views/account.tsx:26-42` first — it is the loader pattern this file follows (feature-flag 404 guard, then the session check).

- [ ] **Step 1: Write the view**

Replace `apps/web/app/views/bulk.tsx`:

```tsx
import { useState } from 'react'
import { PageWrapper } from '@/components/layout'
import { allFormatAbbrs } from '@/lib/bulk/convertRows'
import { requireTier } from '@/lib/entitlements.server'
import { isAuthEnabled } from '@/lib/featureFlags.server'
import { Box, Button, Heading, Input, Stack, Text } from '@chakra-ui/react'
import type { MetaFunction } from 'react-router'

import type { Route } from './+types/bulk'

export const meta: MetaFunction = () => [{ title: 'Bulk conversion — GeoSwap' }]

export async function loader({ request, context }: Route.LoaderArgs) {
  if (!(await isAuthEnabled(context.cloudflare.env, request))) {
    throw new Response('Not found', { status: 404 })
  }

  // Throws 401/403 as a Response; React Router renders the error boundary.
  await requireTier(request, context.cloudflare.env, 'pro')

  return { formats: allFormatAbbrs }
}

type OrderMode = 'yx' | 'xy' | 'both'

export default function Bulk({ loaderData }: Route.ComponentProps) {
  const [file, setFile] = useState<File | null>(null)
  const [headers, setHeaders] = useState<string[]>([])
  const [coordinateColumn, setCoordinateColumn] = useState('')
  const [order, setOrder] = useState<OrderMode>('yx')
  const [formats, setFormats] = useState<string[]>(loaderData.formats)
  const [outputs, setOutputs] = useState<string[]>(['csv'])
  const [error, setError] = useState('')
  const [isConverting, setIsConverting] = useState(false)

  const isGeoJson = Boolean(file?.name.match(/\.(geo)?json$/i))

  // Header sniffing is client-side, so column picking costs no Worker time.
  const onFileChange = async (selected: File | null) => {
    setFile(selected)
    setError('')
    setHeaders([])
    setCoordinateColumn('')

    if (!selected || selected.name.match(/\.(geo)?json$/i)) return

    const firstLine = (await selected.slice(0, 64_000).text()).split(/\r?\n/)[0]
    const delimiter = [',', ';', '\t']
      .map((candidate) => ({
        candidate,
        count: firstLine.split(candidate).length
      }))
      .sort((a, b) => b.count - a.count)[0].candidate
    const sniffed = firstLine
      .replace(/^﻿/, '')
      .split(delimiter)
      .map((header) => header.trim().replace(/^"|"$/g, ''))

    setHeaders(sniffed)
    setCoordinateColumn(
      sniffed.find((header) =>
        /coord|location|position|latlon|lat/i.test(header)
      ) ??
        sniffed[0] ??
        ''
    )
  }

  const convert = async () => {
    if (!file) return

    setIsConverting(true)
    setError('')

    try {
      for (const output of outputs) {
        const form = new FormData()
        form.set('file', file)
        form.set(
          'options',
          JSON.stringify({
            fileType: isGeoJson ? 'geojson' : 'csv',
            coordinateColumn: isGeoJson ? undefined : coordinateColumn,
            order,
            formats
          })
        )

        const response = await fetch(`/api/convert/bulk?output=${output}`, {
          method: 'POST',
          body: form
        })

        if (!response.ok) {
          const body = (await response.json()) as {
            error?: { message?: string }
          }
          throw new Error(body.error?.message ?? 'Conversion failed.')
        }

        const blob = await response.blob()
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')

        link.href = url
        link.download = `${file.name.replace(/\.[^.]+$/, '')}-converted.${
          output === 'geojson' ? 'geojson' : 'csv'
        }`
        link.click()
        URL.revokeObjectURL(url)
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Conversion failed.')
    } finally {
      setIsConverting(false)
    }
  }

  const toggle = (
    value: string,
    list: string[],
    setList: (next: string[]) => void
  ) =>
    setList(
      list.includes(value)
        ? list.filter((item) => item !== value)
        : [...list, value]
    )

  return (
    <PageWrapper alignItems='stretch' justifyContent='flex-start'>
      <Box width='100%' maxWidth='720px' marginX='auto'>
        <Stack gap={6}>
          <Box>
            <Heading textStyle='2xl'>Bulk conversion</Heading>
            <Text color='fg.muted'>
              Upload a CSV or GeoJSON file of up to 10,000 coordinates.
            </Text>
          </Box>

          <Input
            type='file'
            accept='.csv,.txt,.json,.geojson'
            paddingY={1}
            onChange={(event) =>
              onFileChange(event.currentTarget.files?.[0] ?? null)
            }
          />

          {file && !isGeoJson && headers.length > 0 && (
            <Box>
              <Text fontWeight='medium'>Coordinate column</Text>
              {/* ponytail: native select; swap for Chakra's Select (see
                  components/converter/converterPanel.tsx) in a styling pass. */}
              <select
                value={coordinateColumn}
                onChange={(event) => setCoordinateColumn(event.target.value)}
              >
                {headers.map((header) => (
                  <option key={header} value={header}>
                    {header}
                  </option>
                ))}
              </select>
            </Box>
          )}

          <Box>
            <Text fontWeight='medium'>Coordinate order</Text>
            {(['yx', 'xy', 'both'] as OrderMode[]).map((mode) => (
              <label key={mode} style={{ marginRight: '1rem' }}>
                <input
                  type='radio'
                  name='order'
                  checked={order === mode}
                  onChange={() => setOrder(mode)}
                />{' '}
                {mode === 'yx' ? 'Y, X' : mode === 'xy' ? 'X, Y' : 'Both'}
              </label>
            ))}
          </Box>

          <Box>
            <Text fontWeight='medium'>Output formats</Text>
            {loaderData.formats.map((format) => (
              <label key={format} style={{ marginRight: '1rem' }}>
                <input
                  type='checkbox'
                  checked={formats.includes(format)}
                  onChange={() => toggle(format, formats, setFormats)}
                />{' '}
                {format}
              </label>
            ))}
          </Box>

          <Box>
            <Text fontWeight='medium'>File format</Text>
            {['csv', 'geojson'].map((output) => (
              <label key={output} style={{ marginRight: '1rem' }}>
                <input
                  type='checkbox'
                  checked={outputs.includes(output)}
                  onChange={() => toggle(output, outputs, setOutputs)}
                />{' '}
                {output.toUpperCase()}
              </label>
            ))}
          </Box>

          {error && <Text color='fg.error'>{error}</Text>}

          <Button
            onClick={convert}
            loading={isConverting}
            disabled={!file || formats.length === 0 || outputs.length === 0}
          >
            Convert
          </Button>
        </Stack>
      </Box>
    </PageWrapper>
  )
}
```

- [ ] **Step 2: Add the entry point on the account page**

There is no logged-in app nav — `components/landing/nav.tsx` is the marketing nav (anchor links plus `<AuthButton />`). The account page already holds the "Subscription" and "Browser extension" cards, so the bulk link belongs there.

In `apps/web/app/views/account.tsx`, add a card above the Subscription card (`account.tsx:87`), matching the surrounding `Card.Root variant='subtle'` style:

```tsx
<Card.Root variant='subtle'>
  <Card.Body gap={4}>
    <Box>
      <Heading as='h2' size='sm'>
        Bulk conversion
      </Heading>
      <Text color='fg.muted' fontSize='sm'>
        Convert a CSV or GeoJSON file of up to 10,000 coordinates.
      </Text>
    </Box>
    <Button asChild justifyContent='flex-start' variant='outline'>
      <Link href='/bulk'>
        <Icon>
          <LuFileSpreadsheet />
        </Icon>
        Open bulk conversion
      </Link>
    </Button>
  </Card.Body>
</Card.Root>
```

Extend the existing imports in that file: add `LuFileSpreadsheet` to the `react-icons/lu` import, and add `Link` to the `@chakra-ui/react` import.

A `free`-tier user who follows this link gets the 403 from the loader's `requireTier`. That is acceptable for beta — everyone with an account is hand-flipped. Gating the link's visibility on tier is a follow-up for when Phase C makes tiers self-serve.

- [ ] **Step 3: Verify typecheck, tests, and lint**

Run: `./script/test`
Expected: PASS — typecheck, vitest, eslint, prettier

- [ ] **Step 4: Manual verification**

```bash
npm run db:up
./script/server web
```

Then:

1. Sign up locally at `http://localhost:5174/signup`.
2. `npm run db:studio` → set your user's `tier` to `pro`.
3. Visit `/bulk`. Upload a CSV containing a quoted field, a bad row, and an ambiguous pair. Confirm the download has the original columns intact and the bad row marked `error`.
4. Set `tier` to `team` → the same upload still works. Set it to `free` → 403.
5. Re-run with order `Both` → ambiguous rows appear twice, unambiguous rows once.
6. Tick both file formats → two files download.
7. Open the GeoJSON output in a viewer and confirm the formats are visible as properties.

- [ ] **Step 5: Commit**

```bash
npm run format
git add apps/web/app/views/bulk.tsx apps/web/app/views/account.tsx
git commit -m "feat(web): add bulk conversion upload page

Client-side header sniffing keeps column picking instant, and the page posts to
the pro-gated endpoint once per requested output format."
```

---

## Deliberate simplifications

- **Both output formats = two requests**, so the file is parsed twice (~4s at the cap). Upgrade to one request returning a zip via `fflate` if it becomes annoying.
- **Original entry point is a card on `/account`, not a nav link.** There was no logged-in app nav to add to. The agreed signed-in workspace redesign in [issue #18](https://github.com/designmatty/geoswap/issues/18) supersedes this choice with a shared application navbar.
- **The bulk link is visible to any signed-in user**, tier or not; a `free` user gets the loader's 403. Fine while tiers are hand-flipped in beta.

## Post-implementation hardening

The first implementation review replaced the Task 6 native controls with
Chakra UI v3 `FileUpload`, `Select`, `RadioCard`, `Checkbox`, `Field`, and
responsive layout primitives. It also:

- keeps GeoJSON Point geometry encoded as GeoJSON so its standardized X,Y order
  cannot be flipped or doubled by file-level CSV order handling;
- preserves original GeoJSON property types and nested values;
- validates every untrusted API option and supported output before conversion;
- separates the 10MB file limit from multipart request-envelope overhead;
- applies the web-auth feature flag to both the page and API route;
- redirects anonymous page visits to login and renders a deliberate Pro gate;
- adds labeled format metadata, client file inspection, and focused tests.

## Follow-ups (not in this plan)

1. Extension bulk UI — device-auth flow, token storage, popup UI, Firefox `data_collection_permissions` manifest change and store re-review.
2. Async job pipeline — when `row_cap_exceeded` responses show real demand.
3. Quota metering — when Phase C gives it a meaning.
4. Update `.agents/geoswap-pro-features-foundation-stack-implementation-plan.md` to describe the gating convention as `requireTier` rather than `requirePro`.
