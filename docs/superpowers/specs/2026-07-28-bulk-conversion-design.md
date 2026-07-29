# Bulk Conversion — Design

Date: 2026-07-28
Status: approved, ready for implementation planning
Branch: `feature/bulk-conversion`

## Context

Bulk conversion is the first GeoSwap Pro feature. Per the 2026-07-28 reorder in
`.agents/geoswap-pro-features-foundation-stack-implementation-plan.md`, it ships
**before** Phase C (Stripe) and Phase D (extension auth): nothing pro-gated
exists today, so billing would be selling a product that does not exist.

Auth Phases A and B are done. The `web-auth` feature flag stays **off in
production** until this feature is ready to expose, so `/bulk` is reachable only
locally and on preview deploys during development.

## Goals

A signed-in pro user uploads a file of coordinates, picks which column holds the
coordinate and which formats they want, and downloads the converted file with
their original data intact.

Non-goals for v1: asynchronous jobs, R2 storage, quota metering, and the
extension UI. Each has an explicit trigger for revisiting, recorded below.

## Decisions

| Decision              | Choice                            | Rationale                                                                                                                                                                                                                               |
| --------------------- | --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Where conversion runs | Server-side in the Worker         | The only option where the pro gate is real. Client-side conversion would be bypassable by editing client state, and would charge for what the free landing converter already does locally.                                              |
| Sync vs async         | Synchronous, hard row cap         | Measured: 10k rows through `parseUniversal` (all 16 conversions each) = **533ms locally, 0.053ms/row**, 10,000/10,000 parsed. Workers CPU is slower; call it 1.5–2.5s against a 30s CPU limit (paid plan — Hyperdrive requires it).     |
| Response buffering    | Buffered, not streamed            | ~5–10MB output at the 10k cap against a 128MB Worker memory limit. Streaming buys nothing yet.                                                                                                                                          |
| Input formats         | CSV (column pick) + GeoJSON       | CSV is the real GIS workflow; GeoJSON input already works through core's `parseGeoJSON`.                                                                                                                                                |
| Output formats        | CSV, GeoJSON, or both             | User choice, independent of input format.                                                                                                                                                                                               |
| Ambiguous order       | File-level `Y,X` / `X,Y` / `Both` | Predictable output schema; Both emits two rows for an order-ambiguous input and one for an unambiguous one.                                                                                                                             |
| Failed rows           | Never fail the request            | Row emitted with `status: error`, original columns intact, so nothing silently disappears from the user's file.                                                                                                                         |
| Entitlement           | Ordered `tier` column on user     | `free` < `pro` < `team`, matching the tiers the landing page already publishes. A boolean `isPro` would reject a Team user at a pro gate. Hand-flipped during beta; Phase C derives it from the Stripe plan and call sites do not move. |
| Extension             | Endpoint ready, UI later          | Bearer + CORS built in now; the device-auth flow, popup UI, and Firefox manifest change are their own piece of work.                                                                                                                    |

### Rejected

- **Client-side conversion** — unenforceable gate.
- **Async job pipeline (R2 + jobs table + polling)** — the plan's original
  sketch. Revisit when `row_cap_exceeded` responses show users actually hitting
  10k.
- **Zip for "both outputs"** — Workers has no built-in zip. Two requests avoid
  the dependency at the cost of parsing twice (~4s at cap). Upgrade to one
  request returning a zip via `fflate` if the double-parse or the two-download
  prompt becomes annoying.
- **`@turf/meta`** — `features.forEach` is a one-liner.
- **Quota metering** — nothing to meter against until billing exists.

## Data flow

```
/bulk page (loader calls requireTier('pro'))
  1. user drops file  → client sniffs headers + first ~20 rows, no upload yet
  2. user picks: coordinate column, order (Y,X | X,Y | Both), output formats,
                 file format (CSV | GeoJSON | Both)
  3. POST /api/convert/bulk?output=csv|geojson  (multipart: file + options JSON)
       ├─ requireTier('pro')       → 401 / 403, before the body is read
       ├─ Content-Length   → 413 file_too_large (10MB cap)
       ├─ row count        → 413 row_cap_exceeded { cap, rows }
       └─ per row: parseUniversal → buildConversionRows
  4. ← 200, text/csv or application/geo+json, Content-Disposition: attachment
```

Step 2 is entirely client-side — the file is not uploaded until Convert, so
column picking is instant and costs no Worker time. When the user selects Both
file formats, the client issues the two requests sequentially and saves two
files.

The column picker is **CSV-only**. For GeoJSON input the coordinate always comes
from each feature's geometry, so step 2 shows format and order selection only.

The 10,000 row cap counts **input** rows, not output rows — a 10,000-row file in
Both mode legitimately produces up to 20,000 output rows.

## Output schema

One column set across all three order modes, so the CSV shape never changes:

```
<original columns…>, interpretation, status, error, <one column per selected format…>
```

| Column           | Values                                                                               |
| ---------------- | ------------------------------------------------------------------------------------ |
| `interpretation` | `yx`, `xy`, or `n/a` for formats with no order concept (MGRS, geohash, …)            |
| `status`         | `ok`, `assumed_order`, `error`                                                       |
| `error`          | the parser's `ErrorCode` (e.g. `INVALID_FORMAT`), empty when `status` is not `error` |

`status` is precisely:

- `ok` — the input format is unambiguous (MGRS, geohash, Plus Code, …), **or**
  the mode is `Both`, where each interpretation is emitted explicitly and
  nothing is assumed.
- `assumed_order` — the input was order-ambiguous (a bare `Y X` / `X Y` pair
  where both readings are valid) and the file-level order was applied.
- `error` — `parseUniversal` returned an error for this row.

In Both mode an **order-ambiguous** input row emits two output rows. An
unambiguous one (MGRS, geohash, …) still emits a single row — there is only one
reading of it, so inventing a second would be a lie. Output row count is
therefore `input rows + count(ambiguous rows)` in Both mode, not a flat
doubling.

Error rows keep their original columns with empty format fields.

This maps directly onto what `parseUniversal` already returns: `AmbiguousResult`
carries `interpretations: [{ order: 'lat,lng' } & ConversionOutput, { order:
'lng,lat' } & ConversionOutput]`, so both readings come from the parser rather
than being recomputed.

A generated column (`interpretation`, `status`, `error`, or a format abbr) that
collides with an existing header in the user's file is suffixed `_1`, `_2`, …
Without this the original column would be silently overwritten when rows are
serialized — data loss in the user's own file.

The format selector defaults to all formats selected.

GeoJSON output is a `FeatureCollection`: geometry is the decimal pair, and every
selected format lands in `properties` alongside the original attributes,
`interpretation`, `status`, and `error`.

## Modules

Pure logic is separated from Worker plumbing so it tests without mocking a
request. `app/**/*.test.ts` is already the web vitest include, so these are
picked up with no config change.

| File                             | Responsibility                                                                                                                                             |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `app/lib/bulk/parseInput.ts`     | file text + options → `{ headers, rows }`. CSV via papaparse; GeoJSON via `JSON.parse` + `features.forEach` + `getCoord`.                                  |
| `app/lib/bulk/convertRows.ts`    | rows → output rows. Owns order modes, `status` classification, Both-mode row doubling. Uses `parseUniversal` + `buildConversionRows` from `@geoswap/core`. |
| `app/lib/bulk/serialize.ts`      | output rows → CSV string (papaparse `unparse`) or GeoJSON `FeatureCollection` (turf `point` + `featureCollection`).                                        |
| `app/lib/entitlements.server.ts` | `Tier`, `hasTier`, `requireUser`, `requireTier`.                                                                                                           |
| `app/lib/cors.server.ts`         | `withCors`, applied to the bulk route only.                                                                                                                |
| `app/api/convert/bulk.ts`        | auth → limits → `formData()` → delegate → response.                                                                                                        |
| `app/views/bulk.tsx`             | upload, column pick, order and format selection.                                                                                                           |

Routes registered in `app/routes.ts`: `/bulk` and `/api/convert/bulk`.

## Entitlement

Entitlement is an **ordered tier**, not a boolean. The landing page already
publishes three tiers — Free, Pro, and Team, with Team described as "Everything
in Pro" — so a tier that outranks pro is an existing product concept, and a
boolean `isPro` would wrongly reject a Team user at a pro gate.

`tier` text column on the user table, declared through better-auth's
`user.additionalFields` with **`input: false`** so it cannot be set via the
signup payload, plus a Drizzle migration in `packages/db`. Per the repo's
migration convention, the column is additive and defaults to `'free'`, so it
stays backward-compatible with the deployed Worker.

```ts
// app/lib/entitlements.server.ts
const tierRank = { free: 0, pro: 1, team: 2 } as const
export type Tier = keyof typeof tierRank

export const hasTier = (userTier: string | null | undefined, min: Tier) =>
  (tierRank[userTier as Tier] ?? -1) >= tierRank[min]
```

Unknown, null, or malformed values rank `-1` and are denied — the check fails
closed. `requireTier(request, context, 'pro')` reads the session, applies
`hasTier`, and throws a `Response`; loaders and actions short-circuit on the
throw. Bulk conversion gates on `'pro'`, so Team passes automatically.

That is the whole tier system for now: an ordered enum and one comparison. No
per-tier permission matrix, no feature table — a tier ordering answers every
question the product currently asks, and a matrix only earns its place if some
tier ever gets a feature a higher tier lacks.

Phase C replaces the source of truth: `tier` derives from the Stripe
subscription plan name rather than a hand-flipped column, and `requireTier` call
sites do not move. `.agents/geoswap-pro-features-foundation-stack-implementation-plan.md`
describes the gating convention as a first-line `requirePro` call; that wording
should be updated to `requireTier` when Phase D lands.

For the endpoint to accept `Authorization: Bearer` as well as the session
cookie, better-auth's **`bearer()` plugin must be enabled in
`app/lib/auth.server.ts`** as part of this work. Without it the extension-ready
half of the endpoint does not function, and that would only surface later during
the extension work. The device-authorization flow that mints those tokens stays
out of scope.

The entry point is a card on `/account`, not a nav link. There is no logged-in
app nav to add to — `components/landing/nav.tsx` is the marketing nav (anchor
links plus `AuthButton`), and `/account` already holds comparable
"Subscription" and "Browser extension" cards. The link is visible to any
signed-in user; a `free`-tier user following it gets the loader's 403, which is
acceptable while tiers are hand-flipped in beta.

## Errors

Shared `{ error: { code, message } }` shape so the extension can reuse it
verbatim when its UI lands.

| Status | Code               | When                                                                                                                                                   |
| ------ | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 401    | `unauthenticated`  | no session                                                                                                                                             |
| 403    | `tier_required`    | session tier ranks below the required tier; body carries `{ required: 'pro', current: 'free' }` so the UI can name the upgrade                         |
| 413    | `file_too_large`   | `Content-Length` over 10MB, rejected before buffering; re-checked against actual byte length after reading, since a chunked upload may omit the header |
| 413    | `row_cap_exceeded` | over 10,000 rows; returns `{ cap, rows }` so the UI can say "12,431 rows, limit 10,000"                                                                |
| 422    | `column_not_found` | named coordinate column absent from the file                                                                                                           |
| 422    | `empty_file`       | no data rows                                                                                                                                           |

Unparseable rows are not errors at the request level — they come back as
`status: error` rows.

## Dependencies

- **`papaparse`** (new, `apps/web`) — parse + `unparse`. Handles quoted fields
  containing commas and newlines, CRLF, Excel BOM, and auto-detects `,` vs `;`
  vs tab, which matters for GIS exports from European locales. Hand-rolling
  RFC4180 is a bug farm.
- **`@turf/invariant`, `@turf/helpers`** — already in the tree; core's
  `parseGeoJSON` already uses `getCoord`. Declare explicitly in `apps/web`
  rather than relying on transitive resolution.
- Multipart needs nothing: Workers has `request.formData()` natively.

## Testing

Unit tests on the pure modules:

- `parseInput` — quoted fields, CRLF, BOM, semicolon delimiter, missing column,
  GeoJSON feature walk, malformed geometry.
- `convertRows` — `ok` / `assumed_order` / `error` classification, Both-mode row
  doubling, original columns preserved on error rows.
- `serialize` — CSV escaping of values containing commas and quotes, GeoJSON
  property mapping.
- `entitlements` — `hasTier` ordering: `team` passes a `pro` gate, `free` does
  not, and unknown / null / malformed tier values are denied rather than
  defaulting to allowed.

Route-level: 403 without entitlement, 413 over cap, and a happy path asserting
`Content-Type` and `Content-Disposition`.

## Verification

- `./script/test` green (typecheck + vitest + lint + format).
- `./script/server web`, sign in locally, set `tier` to `pro` via `npm run
db:studio`, upload a CSV with quoted fields and a bad row → converted CSV
  downloads with original columns intact and the bad row marked `error`.
- Set `tier` to `team` → the same upload still succeeds; set it to `free` → 403.
- Same file with order `Both` → ambiguous rows appear twice, unambiguous rows
  once.
- GeoJSON output opens in a GeoJSON viewer with formats visible as properties.
- `curl` without a session → 401 `unauthenticated`; signed in as `free` → 403
  `tier_required`; 11k-row file → 413
  `row_cap_exceeded`.

## Follow-ups

1. Extension bulk UI — device-auth flow, token storage, popup UI, Firefox
   `data_collection_permissions` manifest change and store re-review.
2. Async job pipeline — when `row_cap_exceeded` shows real demand.
3. Quota metering — when Phase C gives it a meaning.
