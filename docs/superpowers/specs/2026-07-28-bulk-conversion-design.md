# Bulk Conversion — Design

Date: 2026-07-28
Status: approved, ready for implementation planning
Branch: `feature/bulk-conversion`

> **Note (2026-12-06):** The Team plan was dropped (#49). Tiers are now
> `free` < `pro`. The Team references below are kept as history.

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
| Ambiguous order       | File-level `Y,X` / `X,Y` / `Both` | Predictable output schema; Both reports each requested attempt for order-bearing inputs, retaining failed attempts by default.                                                                                                          |
| Pair-format order     | `Y,X`, `X,Y`, or both columns     | DD, DMS, DDM, Packed DDM, and Packed DMS can be exported latitude-first, longitude-first, or in both explicitly named fields.                                                                                                           |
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
  2. user maps either one coordinate column or separate decimal latitude /
                 longitude / optional altitude columns, then picks output
                 formats, pair-format output order, and file format
                 (CSV | GeoJSON | Both)
  3. POST /api/convert/bulk?output=csv|geojson  (multipart: file + options JSON)
       ├─ requireTier('pro')       → 401 / 403, before the body is read
       ├─ Content-Length / counted body → 413 file_too_large (10MB + 64KB envelope)
       ├─ parsed file size → 413 file_too_large (10MB file cap)
       ├─ row count        → 413 row_cap_exceeded { cap, rows }
       └─ per row: parseUniversal → buildConversionRows
  4. ← 200, text/csv or application/geo+json, Content-Disposition: attachment
```

Step 2 is entirely client-side — the file is not uploaded until Convert, so
column picking is instant and costs no Worker time. When the user selects Both
file formats, the client issues the two requests sequentially and saves two
files.

Uploads are read into a bounded buffer before multipart parsing. The reader
counts every byte, including extra fields, and cancels as soon as the body
exceeds 10MB plus a 64KB multipart allowance. This works even when
`Content-Length` is missing or understated; an oversized declared length is
still rejected before reading. The parsed file has a separate exact 10MB cap.

Structurally malformed CSV (mismatched field counts or broken quoting) is
rejected before conversion with `422 invalid_csv`, so partial parser output
cannot silently discard or misalign user fields. Field-count errors identify
the one-based data row, excluding the header. Empty cells are valid when their
delimiters are present, and coordinate-value failures still become row-level
errors.

CSV supports two layouts:

- One coordinate column containing any format accepted by `parseUniversal`.
  This layout shows the Y,X / X,Y / Both order control.
- Separate decimal latitude and longitude columns, with an optional altitude
  column in meters. The client recommends common `lat`, `latitude`, `lng`,
  `longitude`, `alt`, and `elevation` headers. These columns have explicit
  meaning, so the order control is hidden.

GeoJSON Point geometry already has standardized `[longitude, latitude]` order,
so the client explains that order is automatic and the server keeps the
geometry encoded as GeoJSON when it calls `parseUniversal`.

The 10,000 row cap counts **input** rows, not output rows — a 10,000-row
single-coordinate-column file in Both mode can produce up to 20,000 output
rows.

## Output schema

One column set across all three order modes, so the CSV shape never changes:

```
<original columns…>, latitude, longitude, interpretation, status, error,
<one generated field per selected format and output order…>
```

| Column           | Values                                                                    |
| ---------------- | ------------------------------------------------------------------------- |
| `latitude`       | parsed decimal latitude, or empty when the row is an error                |
| `longitude`      | parsed decimal longitude, or empty when the row is an error               |
| `interpretation` | `yx`, `xy`, or `n/a` for formats with no order concept (MGRS, geohash, …) |
| `status`         | `ok` or `error`                                                           |
| `error`          | a human-readable row or interpretation error; empty when `status` is `ok` |

`status` is precisely:

- `ok` — the selected interpretation or fixed-order coordinate parsed
  successfully.
- `error` — the selected interpretation is invalid, `parseUniversal` returned
  an error, or separate CSV columns contain a missing, non-numeric, or
  out-of-range value.

In Both mode, an order-bearing coordinate input emits Y,X and X,Y rows whether
both interpretations are valid or not. An invalid interpretation is retained
with `status: error`, empty conversion fields, and a specific message such as
`Y,X interpretation is invalid: latitude 120 is outside the valid range of -90
to 90.` Inputs with explicit axis order, including hemisphere-labelled
coordinates and WKT or GeoJSON in a CSV cell, also report both requested
attempts: the defined order succeeds and the opposite order is an error.
Formats with no pair-order concept (MGRS, geohash, …), standalone GeoJSON
uploads, and separately mapped latitude/longitude columns still emit one row.

Error rows keep their original columns with empty format fields. The optional
`errorRows` API option controls which error rows appear in either download:

- `all` (default): retain every attempted interpretation, including errors.
- `failed-inputs`: omit errors for a source input that has a successful
  interpretation; retain all error attempts for inputs with no success.
- `none`: omit every error row and download successful interpretations only.

Filtering happens after conversion and does not change parsing, coordinate
order handling, or the input row cap. Request-level errors still fail the
request. If no successful rows remain in `none` mode, CSV contains its header
row and GeoJSON contains an empty FeatureCollection.

This maps directly onto what `parseUniversal` already returns: `AmbiguousResult`
carries `interpretations: [{ order: 'lat,lng' } & ConversionOutput, { order:
'lng,lat' } & ConversionOutput]`, so both readings come from the parser rather
than being recomputed.

Output formats use the extension's two-column switch-card layout and are
grouped into latitude/longitude, grid systems, location codes, and structured
formats. DD, DMS, DDM, Packed DDM, and Packed DMS each show two inline,
nested output-order checkboxes inside their switch card. Both orders are
enabled by default when the format is selected. The parent switch stays on
while either order is enabled; turning it off clears both orders, and turning
it back on enables both. Deselecting both children also turns the parent off.
The nested checkboxes remain visible but disabled while their switch is off.
Selecting both produces explicitly named fields:
`DD - Latitude, Longitude`, `DD - Longitude, Latitude`,
`DMS - Latitude, Longitude`, `DMS - Longitude, Latitude`, and the equivalent
pairs for DDM, PDDM, and PDMS. Selecting one order emits only that field.
Altitude, when present in DD, stays after the coordinate pair in either order.
Formats without a pair-order concept keep one compact field such as `UTM` or
`MGRS`.

Dedicated `latitude` and `longitude` columns remain in that stable order and
make the resolved decimal coordinate directly usable without parsing a
formatted pair. A generated column (`latitude`, `longitude`, `interpretation`,
`status`, `error`, or an ordered format label) that collides with an existing
header in the user's file is suffixed `_1`, `_2`, … Without this the original
column would be silently overwritten when rows are serialized.

The Y,X / X,Y / Both control under ambiguous coordinate handling resolves
**input ambiguity**. The pair-format output-order checkboxes independently
control how the already-resolved result is rendered.

The API represents each selected pair order as its own format token:

```json
{
  "formats": ["DD_YX", "DD_XY", "MGRS"],
  "precision": "medium",
  "padDecimals": false,
  "errorRows": "all"
}
```

The five pair formats require an `_YX` or `_XY` suffix. Selecting both orders
includes both tokens. Formats without a pair order keep their abbreviation
without a suffix.

`precision` is required and accepts the extension-compatible `low`, `medium`,
or `high` presets. These presets remain shared with the extension through
`@geoswap/core`:

| Preset   | DD decimals | DMS seconds | DDM minutes | UTM decimals | MGRS digits | Maidenhead | Geohash | Plus Code | ECEF decimals |
| -------- | ----------- | ----------- | ----------- | ------------ | ----------- | ---------- | ------- | --------- | ------------- |
| `low`    | 3           | 0           | 1           | 0            | 6           | 8          | 7       | 8         | 0             |
| `medium` | 5           | 1           | 3           | 0            | 10          | 12         | 10      | 12        | 0             |
| `high`   | 7           | 3           | 5           | 2            | 10          | 14         | 12      | 15        | 2             |

`padDecimals` is also required. When true, decimal-based outputs retain
trailing zeroes to the selected precision, including the dedicated CSV
`latitude` and `longitude` columns. GeoJSON geometry remains numeric, where
trailing-zero representation has no semantic meaning.

The format selector defaults to all formats selected and both nested orders
enabled for each pair format.

Download results uses independent switch cards for CSV and GeoJSON. CSV is
enabled by default, either result type can be selected alone, and selecting
neither disables conversion.

An Error rows selector exposes all three modes. It defaults to including all
errors and explains that omitting failed alternatives keeps errors for inputs
with no successful interpretation.

GeoJSON output is a `FeatureCollection`: geometry is the decimal pair, and every
selected format lands in `properties` alongside the original attributes,
`interpretation`, `status`, and `error`. Original GeoJSON property values retain
their JSON types, including nested objects and arrays.

## Modules

Pure logic is separated from Worker plumbing so it tests without mocking a
request. `app/**/*.test.ts` is already the web vitest include, so these are
picked up with no config change.

| File                             | Responsibility                                                                                                                                             |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `app/lib/bulk/parseInput.ts`     | file text + options → `{ headers, rows }`. CSV via papaparse; GeoJSON via `JSON.parse` + `features.forEach` + `getCoord`.                                  |
| `app/lib/bulk/convertRows.ts`    | rows → output rows. Owns order modes, `status` classification, Both-mode row doubling. Uses `parseUniversal` + `buildConversionRows` from `@geoswap/core`. |
| `app/lib/bulk/serialize.ts`      | output rows → CSV string (papaparse `unparse`) or GeoJSON `FeatureCollection` (turf `point` + `featureCollection`).                                        |
| `app/lib/bulk/options.ts`        | untrusted options JSON → validated file type, input order, pair-format output orders, and unique supported formats.                                        |
| `app/lib/bulk/constants.ts`      | shared row, file-size, request-envelope, and output-format limits.                                                                                         |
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

> The original navigation decision below is superseded by the agreed signed-in
> workspace redesign in [issue #18](https://github.com/designmatty/geoswap/issues/18),
> which adds Bulk conversion to the shared application navbar.

The original entry point is a card on `/account`, not a nav link. There is no logged-in
app nav to add to — `components/landing/nav.tsx` is the marketing nav (anchor
links plus `AuthButton`), and `/account` already holds comparable
"Subscription" and "Browser extension" cards. The link is visible to any
signed-in user; a `free`-tier user following it gets the loader's 403, which is
acceptable while tiers are hand-flipped in beta.

## Errors

Shared `{ error: { code, message } }` shape so the extension can reuse it
verbatim when its UI lands.

| Status | Code               | When                                                                                                                                           |
| ------ | ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| 401    | `unauthenticated`  | no session                                                                                                                                     |
| 403    | `tier_required`    | session tier ranks below the required tier; body carries `{ required: 'pro', current: 'free' }` so the UI can name the upgrade                 |
| 413    | `file_too_large`   | Declared or counted request body exceeds 10MB + 64KB, or the parsed file exceeds 10MB; oversized bodies are cancelled before multipart parsing |
| 413    | `row_cap_exceeded` | over 10,000 rows; returns `{ cap, rows }` so the UI can say "12,431 rows, limit 10,000"                                                        |
| 422    | `column_not_found` | named coordinate column absent from the file                                                                                                   |
| 422    | `invalid_csv`      | mismatched field counts or broken quoting; field-count errors include the one-based data row in `row`                                          |
| 422    | `empty_file`       | no data rows                                                                                                                                   |
| 422    | `invalid_request`  | malformed options, unsupported/duplicate formats, incomplete/overlapping CSV mapping, or unsupported output type                               |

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

- `parseInput` — quoted fields, CRLF, BOM, semicolon delimiter, combined and
  separate coordinate mappings, optional/invalid altitude values, missing
  columns, GeoJSON feature walk, standardized geometry order, property-type
  preservation, malformed geometry/features/properties.
- `convertRows` — `ok` / `error` classification, valid and invalid Both-mode
  rows, detailed interpretation failures, fixed-order input, both pair-format
  output orders (including packed formats and DD altitude), and original
  columns preserved on error rows.
- `serialize` — dedicated decimal latitude/longitude columns, abbreviated
  non-pair format headers, explicit ordered pair-format headers, collision
  handling, CSV escaping of values containing commas and quotes, and GeoJSON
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
- Same CSV with order `Both` → ambiguous rows appear twice, unambiguous rows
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
