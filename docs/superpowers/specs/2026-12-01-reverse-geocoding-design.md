# Reverse Geocoding — Design

Date: 2026-12-01
Status: in progress (server and Convert done; bulk, extension and docs to follow)
Branch: `feature/reverse-geocoding`

> **Note (2026-12-06):** The Team plan was dropped (#49), so `MONTHLY_UNITS`
> has no `team` entry and the Team part of open question 2 is moot.

## Context

Reverse geocoding (a place name for a coordinate) is roadmap item 2 in
`.agents/geoswap-pro-features-foundation-stack-implementation-plan.md`, after
bulk conversion, which has shipped. It is a listed Pro feature in `AGENTS.md`
and on the landing page's pricing card, but today it exists only as
placeholders:

- the extension's Pro "Location" card says _"Reverse geocoders are expensive
  :("_ (`apps/extension/src/components/results/resultColumn.tsx`);
- the web readings list names only the two demo points and labels every other
  reading `Reading A` / `Reading B`
  (`apps/web/app/components/landing/heroConverterState.ts`, `placeFor`).

Unlike bulk conversion, this feature has a per-request cost paid to a third
party, so it is the first Pro feature that needs a quota from day one.

Some of the foundation plan is out of date here. Production now runs
PlanetScale Postgres through Hyperdrive, not Neon, and Pro gating uses
`requireTier(request, env, 'pro')`, not `requirePro`. The plan's PostGIS note
does not apply, because the cache below is keyed by rounded integers rather
than geometry.

## Goals

A signed-in Pro user converting a coordinate sees the place each reading falls
in (for example _"Giza, Giza Governorate, Egypt"_), can copy it, and can opt
into a location column when converting a file in bulk.

Non-goals for v1:

- street-level addresses
- a location-detail preference
- languages other than English
- the extension UI
- an edge (Cloudflare Cache API) cache

Each has a trigger for revisiting under Follow-ups.

## Decisions

| Decision          | Choice                                                    | Rationale                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ----------------- | --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Provider          | **BigDataCloud** server-side Reverse Geocoding API        | Compared on 2026-12-01 against open-geocode, OpenCage, LocationIQ, Stadia Maps, Mapbox and Geoapify. BigDataCloud is the only option that is free at our volume, lets us store results, needs no attribution and runs from a Worker with no new infrastructure. It returns locality-level results (no street addresses), which is exactly what "location name from coordinates" asks for. Free tier is 50k requests/month, then Bronze at US$19.95/mo for 500k. |
| Detail level      | Locality only                                             | The provider stops at locality by design. Street level is a later provider tier (Follow-ups).                                                                                                                                                                                                                                                                                                                                                                   |
| Provider seam     | One `ReverseGeocoder` interface, chosen in one function   | A later change routes high-precision users to a street-level provider. Nothing outside `app/lib/geocode/` knows which provider answered.                                                                                                                                                                                                                                                                                                                        |
| Caching           | Postgres table, 4 decimal places (~11 m), 180-day refresh | BigDataCloud's reverse geocoding FAQ: _"BigDataCloud places no restrictions on storing geocoding results."_ Terms clause 3.12 forbids storage for **Unlimited Subscriptions**. We use metered plans, so it should not apply, but we confirm with BigDataCloud in writing before launch (Open questions). The key includes provider, detail and language, so a later street-level tier never mixes with locality results. The cache holds no user id.            |
| Ambiguous input   | Each reading is its own lookup                            | A `Y,X` / `X,Y` input has two readings that land in different places; naming both is the point of the feature.                                                                                                                                                                                                                                                                                                                                                  |
| Quota             | Monthly units per user, charged for every lookup          | A product limit the user can predict. A cache hit still costs one unit, so the user sees the same count whether or not someone else looked up the point first. Units, not requests, so a street-level lookup can later weigh more (2–4x).                                                                                                                                                                                                                       |
| Where lookups run | Server-side in the Worker                                 | The API key stays secret and the Pro gate is real. BigDataCloud's free keyless client-side endpoint is off-limits: its fair-use policy requires the call to originate on the device that produced the coordinates, and bans server calls.                                                                                                                                                                                                                       |
| Bulk              | Optional `location` column, **off by default**            | Each distinct point in the file costs one unit. Capped at 1,000 distinct points per file in v1, because BigDataCloud has no batch endpoint and the bulk request is synchronous.                                                                                                                                                                                                                                                                                 |
| Extension         | Endpoint ready (bearer + CORS), UI after Phase D          | The extension needs sign-in with a Pro account first. That is the device-auth work in Phase D of the foundation plan.                                                                                                                                                                                                                                                                                                                                           |

### Rejected

- **open-geocode (self-hosted)**. It gives street-level results with no per-lookup
  fee, but it is a native Rust server reading a 17–30 GB memory-mapped file,
  so it cannot run on Workers. It would be a second service to host, secure
  and rebuild from OpenStreetMap (planet build: about 3–5 h on a 24-core
  machine). It is also very new (v1.0.0 released 2026-11-23). It is the leading
  candidate for the street-level tier.
- **Mapbox Permanent Geocoding**. Results can be stored, but it costs
  $4–5 per 1,000, about 100x BigDataCloud. Mapbox's 100k free lookups are
  "Temporary" results, which may not be cached.
- **OpenCage**. Its storage terms are the best of the paid options, but there
  is no free production tier ($50/mo minimum).
- **Stadia Maps, LocationIQ, Geoapify**. Stadia allows storage only on its
  $80/mo plan, LocationIQ's free tier caches for 48 h only, and Geoapify's
  storage terms are not stated.
- **Cloudflare Cache API in front of Postgres**. The cache is per data centre,
  and every lookup is charged quota anyway, so the only saving is one
  Hyperdrive query. Revisit if cache reads show up in latency.
- **Daily quota**. A daily cap would block a single bulk file well within a
  reasonable monthly allowance.

## Data flow

```
Convert page (Pro)                       Bulk page (Pro, location column on)
  input → convertInput() (client)          POST /api/convert/bulk { location: true }
  for each valid reading:                    ├─ … existing bulk steps …
    GET /api/reverse-geocode?lat&lon         ├─ distinct rounded points ≤ 1,000
                                             ├─ reserve units for all of them
GET /api/reverse-geocode                     └─ reverseGeocodeMany() → location column
  ├─ requireTier('pro')           → 401 / 403
  ├─ validate lat, lon, detail    → 422 invalid_request
  ├─ reserve 1 unit               → 429 quota_exceeded
  ├─ cache hit (fresh)?           → return
  ├─ BigDataCloud (5 s timeout)   → 502 geocoder_failed / 503 geocoder_unavailable
  │    (on failure: refund the unit)
  ├─ upsert cache
  └─ 200 { place, detail, usage }
```

`reverseGeocode` and `reverseGeocodeMany` live in `app/lib/geocode/` and are
shared by both routes. Neither route calls the provider directly.

## API

`GET /api/reverse-geocode?lat=<number>&lon=<number>[&detail=locality]`

- `lat` must be in [-90, 90] and `lon` in [-180, 180] after `Number()`.
  Anything else returns `422 invalid_request`. `lon` is not wrapped, because
  the Convert map pick already wraps (`formatMapPointInput`).
- `detail` is optional. Its only valid value in v1 is `locality`; any other
  value returns `422 invalid_request`. Accepting the parameter now means
  adding `street` later is not a breaking change for installed extensions.
- Auth is the session cookie or `Authorization: Bearer`, as on
  `/api/convert/bulk`.
- The response carries `Cache-Control: private, max-age=86400`, so a browser
  revisiting the same reading uses its own copy.

```jsonc
{
  "place": {
    "label": "Bulaq Abu al Ila, Cairo, Egypt",
    "locality": "Bulaq Abu al Ila",
    "city": "Cairo",
    "region": "Al Qahirah",
    "regionCode": "EG-C",
    "country": "Egypt",
    "countryCode": "EG",
    "postcode": "11519",
    // Reserved for the street-level tier; always null in v1.
    "street": null,
    "housenumber": null
  },
  "detail": "locality",
  "usage": { "used": 113, "limit": 10000, "resetsAt": "2027-01-01T00:00:00Z" }
}
```

`place` is `null` when the point has no named locality or country, such as open
ocean. A `null` place still costs a unit, because the provider was asked.

**Label rules.** Join locality, city, region and country with `", "`,
dropping empty and repeated parts. BigDataCloud's locality is the most
specific named area (a district, suburb, town or village), and city is the
city around it, so the example above keeps both. A city-state's repeated
name appears once: _"Downtown Core, Singapore"_. The country in the label is
its common English name (`shortCountryName`, see Web: Homepage preview):
_"City of Westminster, London, United Kingdom"_. The `country` field keeps
BigDataCloud's official name.

- **The region** (state, province) is in the label only for countries whose
  places are named with one, the US, Canada and Australia (_"Pitman, New
  Jersey, United States"_), or when there is no locality or city. Elsewhere
  it is left out: _"Toledo, Spain"_, not _"Toledo, Castilla-La Mancha,
  Spain"_. The `region` field is always filled.
- **The city is checked.** For a suburb BigDataCloud's city can be a
  neighbouring city: Pitman, a New Jersey borough, comes back with the city
  Philadelphia, and Oak Ridge, Florida, with Orlando. Against
  `localityInfo.administrative`, the city is kept when the locality is an
  administrative area under it (Brooklyn, level 7, in New York City, level
  5), or, when the locality has no administrative entry, when the city is
  above municipal level 8 (Cairo, level 4). Otherwise `city` is `null`.
  With no administrative entry for the city there is nothing to check, and
  it is kept.

A change to these rules needs a migration that deletes the cached
BigDataCloud rows, because the cache holds mapped places
(`0006_reverse_geocode_cache_relabel`).

When country is empty, an entry in `localityInfo.informative` that is itself
water names the place (_"Pacific Ocean"_), with every other field `null`. The
entry's name must be water (ocean, sea, gulf, bay, strait, channel), or its
description must start with one. A real ocean point's locality is a region
such as _"Polynesian Triangle"_, described as _"… in the Pacific Ocean"_, and
must not win. These rules were checked against real responses on 2026-12-01.

## Provider seam

```ts
// app/lib/geocode/types.ts
export type LocationDetail = 'locality' // 'street' joins in the street tier
export interface Place {
  label: string
  locality: string | null
  city: string | null
  region: string | null
  regionCode: string | null
  country: string | null
  countryCode: string | null
  postcode: string | null
  street: string | null
  housenumber: string | null
}
export interface ReverseGeocoder {
  id: string // cache key part, e.g. 'bigdatacloud'
  reverse(
    point: { lat: number; lon: number },
    options: { detail: LocationDetail; language: string; signal: AbortSignal }
  ): Promise<Place | null>
}
```

`geocoderFor(detail, env)` is the only place that picks a provider. In v1 it
always returns the BigDataCloud geocoder. The street-level tier changes only
this function and adds a second `ReverseGeocoder`.

## Storage

Two additive tables in `packages/db/src/reverseGeocode.ts`, exported through the
schema barrel, with one Drizzle migration. Both are additive, so the
migration is safe to run before deploy.

```ts
// Shared across users: holds no user id.
export const reverseGeocodeCache = pgTable(
  'reverse_geocode_cache',
  {
    provider: text('provider').notNull(),
    detail: text('detail').notNull(),
    language: text('language').notNull(),
    latE4: integer('lat_e4').notNull(), // Math.round(lat * 1e4)
    lonE4: integer('lon_e4').notNull(),
    place: jsonb('place'), // null = provider found no place
    fetchedAt: timestamp('fetched_at').defaultNow().notNull()
  },
  (t) => [
    primaryKey({
      columns: [t.provider, t.detail, t.language, t.latE4, t.lonE4]
    })
  ]
)

// Counts only: no coordinates, no place names.
export const reverseGeocodeUsage = pgTable(
  'reverse_geocode_usage',
  {
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    period: text('period').notNull(), // 'YYYY-MM', UTC
    units: integer('units').notNull().default(0)
  },
  (t) => [primaryKey({ columns: [t.userId, t.period] })]
)
```

**Reserving units** is one atomic statement, so two concurrent lookups cannot
both slip under the limit:

```sql
INSERT INTO reverse_geocode_usage (user_id, period, units) VALUES ($1, $2, $3)
ON CONFLICT (user_id, period) DO UPDATE
  SET units = reverse_geocode_usage.units + EXCLUDED.units
  WHERE reverse_geocode_usage.units + EXCLUDED.units <= $4
RETURNING units
```

Inserting a first row for a period also needs `$3 <= $4`, checked before the
statement runs. No returned row means `429 quota_exceeded`. A provider failure
refunds its units with a plain decrement.

**Cache freshness.** An entry older than 180 days is refetched and
overwritten. There is no deletion job, because the table only grows with
distinct points looked up. Add a job if it ever matters.

## Quota

All limits live in `app/lib/geocode/constants.ts`.

| Constant                  | v1 value                        | Notes                                                                                                            |
| ------------------------- | ------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `MONTHLY_UNITS`           | `{ pro: 10_000, team: 10_000 }` | Initial guess, revisit with real usage (Open questions). Worst case on Bronze is about $0.40 per user per month. |
| `DETAIL_WEIGHT`           | `{ locality: 1 }`               | `street` joins at 2–4x when a street provider is chosen.                                                         |
| `CACHE_DECIMALS`          | `4`                             | About 11 m.                                                                                                      |
| `CACHE_MAX_AGE_DAYS`      | `180`                           |                                                                                                                  |
| `BULK_LOCATION_POINT_CAP` | `1_000`                         | Distinct rounded points per bulk file.                                                                           |
| `UPSTREAM_TIMEOUT_MS`     | `5_000`                         | Per BigDataCloud call.                                                                                           |
| `UPSTREAM_CONCURRENCY`    | `6`                             | Workers' limit on connections waiting for response headers.                                                      |

The `usage` object in every response lets the UI show the remaining count
without a separate request.

The whole BigDataCloud account has its own ceiling too. Without
pay-as-you-go, BigDataCloud returns HTTP 403 once the monthly allowance is
spent. We map that to `503 geocoder_unavailable` and refund the unit. A
global counter of our own is not needed in v1.

## Web: Convert

- The `convert.tsx` loader already computes `canPickPoint: hasTier(user.tier,
'pro')`. A matching `canLocate` flag gates reverse geocoding.
- For each valid reading, a `useFetcher` loads
  `/api/reverse-geocode?lat&lon`, using the reading's decimal coordinate
  rounded to 6 places. Parsing stays submit-driven: lookups fire when `?q=`
  changes, never per keystroke.
- **Reading header.** `reading.place` shows the place label in place of
  `Reading A`, falling back to `Reading A` while loading or on any error. The
  demo-point names in `placeFor` stay for signed-out visitors on the homepage.
- **Location row.** A copyable "Location" row at the top of the selected
  reading's conversion sheet, matching the extension's Location card. Its
  states:
  - _Loading…_
  - the label
  - _No named place_
  - _Location limit reached, resets 1 Jan_ (429)
  - _Location unavailable_ (5xx)
- Free users see no lookups and no Location row. A Pro upsell is out of scope.

## Web: Bulk

- `BulkOptions` gains `location: boolean`, optional and defaulting to `false`,
  so existing clients are unaffected. In the UI it is a switch card labelled
  "Location (Pro lookup)", **unchecked by default**, with copy explaining it
  uses one location lookup per distinct point.
- The new output column `location` follows the existing collision rule
  (`location_1`, …). In GeoJSON output it is a `location` property.
- **Counting.** Distinct points are counted by the cache key (4 decimal
  places) over `status: ok` rows. In Both mode each reading counts separately.
  - Over `BULK_LOCATION_POINT_CAP`: `413 location_cap_exceeded { cap, points }`
    before any lookup.
  - Over the remaining quota: `429 quota_exceeded { limit, used, needed }`
    before any lookup.
  - Units for every distinct point are reserved up front.
- `reverseGeocodeMany` resolves cache hits in one query per chunk of 500 keys,
  then calls the provider for misses with `UPSTREAM_CONCURRENCY` in flight.
- **Failed lookups.** A point whose lookup fails is refunded. Its cell
  writes _"Location unavailable"_ or _"No named place"_. (The bulk
  `formatErrors` mode this once followed was removed when UPS made every
  format hold every point; add a choice back here if leaving the cell empty
  is wanted.) Row
  `status` is unchanged, because location is an extra, not part of
  conversion.
- If the provider is unavailable for every miss, the request still succeeds
  with those cells marked. The user keeps their conversion.

## Web: Homepage preview

> **Superseded (2026-12-08)** by `2026-12-08-offline-country-lookup-design.md`.
> The homepage and the signed-out `/convert` now show the country, worked out
> on the device, and this preview's endpoint, token, rate limit, flag and pool
> are removed. The section is kept for the record.

Added 2026-12-01. The homepage converter names readings for everyone,
signed in or not, as a teaser for Pro. It is limited three ways: what it
answers, where it works, and how much it can cost.

**What it answers.** A short, city-level label: city and country,
_"Cairo, Egypt"_. A city-state names itself once (_"Singapore"_). Without
both it falls back, in order, to:

- the locality, with the country when there is one (_"Siwa, Egypt"_);
- the city alone;
- the region, with the country (_"Al Qahirah, Egypt"_);
- the country alone;
- the provider's label, which is how a body of water is named
  (_"Pacific Ocean"_).

The country is its common English name, taken from the ISO code with
`Intl.DisplayNames`: _"London, United Kingdom"_, where BigDataCloud says
_"United Kingdom of Great Britain and Northern Ireland"_. Six names that read
oddly in a label are overridden: DR Congo, Congo, Hong Kong, Macao, Myanmar
and Palestine. Without a usable code the provider's name is used. Pro labels
use the same short names.

This is `previewLabel` and `shortCountryName` in `app/lib/geocode/place.ts`.
Pro lookups keep their fuller label (locality, city, country, and the
region where it is named).
Points
are rounded to 2 decimal places (about 1.1 km) in the browser, before they
are sent, and again on the server. The district, postcode and anything finer
stay Pro (`cityLevelPlace` in `app/lib/geocode/place.ts`). The preview
shares `reverse_geocode_cache` with Pro lookups: the provider's answer for a grid
point is the same whoever asks. The hand-written demo names (_"Great Pyramid
of Giza, Egypt"_) stay in the reading headers; the Location row shows the
looked-up name. Both readings of an ambiguous input are looked up. Signed-in
Pro users get the same preview on the homepage; their full lookups are on
Convert.

**Where it works.** `GET /api/reverse-geocode/preview?lat&lon&t` checks, cheapest
first:

1. **Host and flag.** Only `geoswap.io`, preview deploys
   (`*-geoswap-web.mttwllms.workers.dev`) and `localhost`, and only with the
   Flagship flag `web-location-preview` on for that environment. Anything
   else gets 404. The flag is the off switch if the preview is abused.
2. **Homepage fetch.** `Sec-Fetch-Site: same-origin` (set by the browser,
   not page scripts) and a `Referer` of `/` on the same origin. No CORS
   headers. Otherwise 403.
3. **Token.** The homepage loader issues `<expires>.<HMAC>`, valid for an
   hour, signed with `BETTER_AUTH_SECRET` over the host, the visitor's IP
   (`CF-Connecting-IP`) and the expiry. A token cannot move to another host
   or IP. Otherwise 403.
4. **Rate limit.** 10 lookups a minute per IP through the Workers Rate
   Limiting binding `GEOCODE_PREVIEW_LIMITER`. Over it, 429. Without the
   binding, 503: it fails closed.

None of these stops a determined script on its own, since headers can be
forged outside a browser. Together they keep other websites out and make
scripting expensive; the budget below caps the cost.

**How much it can cost.** Cached answers are free. A provider lookup draws
one unit from a monthly pool per environment, in `reverse_geocode_pool_usage`
(migration `0005_reverse_geocode_pool_usage`): 5,000 for production and 500 each for
preview deploys and local development (`PREVIEW_MONTHLY_UNITS`). The pools
never touch Pro users' quotas. When a pool is spent, lookups answer 503 and
the Location row says _Location unavailable_. A provider failure refunds the
unit.

| Status | Code                   | When                                                |
| ------ | ---------------------- | --------------------------------------------------- |
| 404    | (none)                 | host not allowed, or the flag is off                |
| 403    | `forbidden`            | not a same-origin homepage fetch, or a bad token    |
| 429    | `rate_limited`         | more than 10 lookups a minute from this IP          |
| 422    | `invalid_request`      | bad `lat` or `lon`                                  |
| 503    | `preview_unavailable`  | the month's pool is spent, or no rate-limit binding |
| 503    | `geocoder_unavailable` | no provider key                                     |
| 502    | `geocoder_failed`      | provider failure; the unit is refunded              |

## Extension

Not in v1. The endpoint is ready for it:

- **CORS.** `cors.server.ts` allows `POST, OPTIONS`; it gains `GET`. `*`
  remains safe because the route authorizes with a bearer token, never a
  cookie, cross-origin.
- **Error shape.** The shared `{ error: { code, message, …detail } }` shape
  already used by bulk conversion.

After Phase D, the Location card uses `useIsProAccount` and the same
endpoint. Signed-out users see _"Sign in with Pro to see location"_ in place of
the current placeholder text. Lookup results stay in memory and are never
written to `storeSubmitted`, so the Results view still renders from storage
without network calls.

## Errors

| Status | Code                    | When                                                                                                                   |
| ------ | ----------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| 401    | `unauthenticated`       | no session or bearer token                                                                                             |
| 403    | `tier_required`         | tier below `pro`; body carries `{ required, current }`                                                                 |
| 413    | `location_cap_exceeded` | bulk only: more than 1,000 distinct points; `{ cap, points }`                                                          |
| 422    | `invalid_request`       | missing/non-numeric/out-of-range `lat` or `lon`, unsupported `detail`                                                  |
| 429    | `quota_exceeded`        | monthly units spent; `{ limit, used, resetsAt }` (bulk adds `needed`)                                                  |
| 502    | `geocoder_failed`       | provider timeout, network error, non-JSON or unexpected response; unit refunded                                        |
| 503    | `geocoder_unavailable`  | `BIGDATACLOUD_API_KEY` unset (nothing charged), or provider returned 402/403 (bad key or account quota); unit refunded |
| 503    | `account_check_failed`  | the session or tier lookup itself failed, as on `/api/convert/bulk`                                                    |
| 500    | `lookup_failed`         | anything else unexpected, such as the database failing mid-lookup                                                      |

## Configuration and privacy

- **API key.** A new Worker secret, `BIGDATACLOUD_API_KEY`:
  - local: `apps/web/.env`, with a placeholder added to `.env.example`;
  - CI: the deploy workflow's secrets file;
  - typing: `Env` via `wrangler types`.
  - It is never logged and never returned to the client. Unset locally means
    `503 geocoder_unavailable`, so development works without a key.
- **What leaves us.** BigDataCloud receives the cache grid point (4 decimal
  places, about 11 m) and nothing about the user. The key travels in the
  `x-bdc-key` header, never in the URL. Its reverse geocoding page says coordinates are
  _"processed and discarded - never stored."_
- **What we store.**
  - `reverse_geocode_cache` holds rounded coordinates and place names with no user
    link.
  - `reverse_geocode_usage` holds counts only.
  - Coordinates are not logged.
- **Before production launch.** The privacy policy, and the extension's Firefox
  `data_collection_permissions` once the extension calls the endpoint, must
  say that Pro location lookups send coordinates to a third-party provider.

## Modules

| File                                                         | Responsibility                                                                               |
| ------------------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| `packages/db/src/reverseGeocode.ts`                          | `reverseGeocodeCache`, `reverseGeocodeUsage` tables (+ migration, barrel export).            |
| `app/lib/geocode/types.ts`                                   | `Place`, `LocationDetail`, `ReverseGeocoder`.                                                |
| `app/lib/geocode/constants.ts`                               | quota, weight, cache, cap and timeout constants.                                             |
| `app/lib/geocode/bigDataCloud.ts`                            | `ReverseGeocoder` over `api-bdc.net/data/reverse-geocode`; response → `Place` + label rules. |
| `app/lib/geocode/provider.server.ts`                         | `geocoderFor(detail, env)`, the one place a provider is chosen.                              |
| `app/lib/geocode/keys.ts`                                    | cache key rounding, grid ids, quota period and reset time, point validation.                 |
| `app/lib/geocode/store.server.ts`                            | `GeocodeStore`: the SQL for reserve/refund/used and cache read/upsert, behind an interface.  |
| `app/lib/geocode/reverseGeocode.server.ts`                   | `reverseGeocode` / `reverseGeocodeMany`: quota → cache → provider → cache, with refunds.     |
| `app/api/reverseGeocode.ts`                                  | auth → validate → `reverseGeocode` → JSON, CORS, `Cache-Control`.                            |
| `app/lib/bulk/*`                                             | `location` option, distinct-point counting, column and serialization.                        |
| `app/components/converter/readingLocation.ts`                | API response → `ReadingLocation` state, the Location row's text, the lookup URL.             |
| `app/components/converter/useReadingLocations.ts`            | one `fetch` per reading when the readings change; nothing when not Pro.                      |
| `app/views/convert.tsx`, `components/landing/heroConverter*` | `canLocate`, reading header and Location row.                                                |

Routes registered in `app/routes.ts`: `/api/reverse-geocode` (`app/api/reverseGeocode.ts`) and `/api/reverse-geocode/preview` (`app/api/reverseGeocodePreview.ts`).

## Testing

Unit tests (vitest, `app/**/*.test.ts`), with no real network calls: the
provider is a fake `ReverseGeocoder` or a stubbed `fetch`.

- **`bigDataCloud`**
  - response mapping and label rules: locality vs city fallback, duplicate
    parts (Singapore), the region by country, the city check (Pitman, Oak
    Ridge, Brooklyn), ocean via `informative`, empty response returns `null`;
  - HTTP 403/402 become unavailable;
  - timeout aborts.
- **`cache`**
  - rounding at the 4-place boundary, negative coordinates and ±180;
  - key isolation by provider, detail and language;
  - stale entries are refetched.
- **`quota`**
  - reserve up to the limit, refuse past it, refund on failure;
  - a new month starts at zero;
  - concurrent reservations do not overshoot. This runs against a real
    Postgres in `store.server.db.test.ts`, which is opt-in
    (`GEOSWAP_TEST_DATABASE_URL`) because CI has no database. The other tests
    use an in-memory `GeocodeStore`.
- **`reverseGeocode`**
  - a hit charges but does not call the provider;
  - a miss calls and stores;
  - a provider failure refunds and returns the right error code.
- **`reverseGeocodeMany`**
  - dedupe by key;
  - the concurrency ceiling is respected;
  - partial failures are refunded per point.
- **Route**
  - 401, 403, 422 (each bad parameter), 429 with `resetsAt`, the happy path
    with the `Cache-Control` header, and CORS preflight.
- **Bulk**
  - `location` off produces the same output as today, byte for byte;
  - when on: the column, collision suffix, Both mode counting two points,
    `reason` / `blank` cells, 413 over the point cap, and 429 over the
    remaining quota.
- **Convert**
  - a free user triggers no fetch;
  - a Pro user's reading header falls back to `Reading A` on error.

## Verification

- `./script/test` green.
- `./script/server web` with a real `BIGDATACLOUD_API_KEY` in `apps/web/.env`.
  Sign in, then set `tier` to `pro` with `npm run db:studio`.
  - Convert `30.0444, 31.2357`: both readings get place names, and Location
    copies.
  - Convert the same input again: a `reverse_geocode_cache` hit, and `units` still
    goes up by 2.
  - An ocean point (`0, -140`) shows _"Pacific Ocean"_ or _No named place_.
  - Set `units` to the limit: _Location limit reached_.
  - Remove the key: _Location unavailable_, and conversion is unaffected.
- With `tier` set to `free`: no lookup requests in the network panel.
- Bulk: a 50-row CSV with Location on gets a `location` column. With it off,
  the output is identical to `main`.
- `curl` without a session returns 401; with a bearer token for a Pro user, 200.

## Open questions

1. **BigDataCloud storage confirmation.** Get written confirmation that terms
   clause 3.12's storage ban covers only Unlimited Subscriptions, and that a
   paid product may use the free tier. This blocks production launch, not
   development.
2. **Quota size.** Is 10,000 units/month per Pro user right? Does Team get
   more, per seat or pooled? (Team has no seats yet.) Moot for Team, which
   was dropped (#49).
3. **Showing remaining units.** Show them on `/account`, in Convert, or only
   when low?
4. **Pay-as-you-go.** Turn on BigDataCloud's pay-as-you-go when moving to
   Bronze, or keep the hard 403 ceiling as a cost cap?

## Follow-ups

1. **Street-level tier.** Triggered by users asking for addresses, or by bulk
   usage making a self-hosted provider worthwhile.
   - **Provider.** Mapbox Permanent or a self-hosted open-geocode, added
     behind `geocoderFor`.
   - **Preference.** A new `locationDetail` field in `CoordinatePreferences`
     (`street` | `locality` | `region`), normalized to `locality` for stored
     values that predate it. Advanced precision mode shows it as its own
     Chakra `Select`, beside the per-format numbers. Basic mode derives it:
     `low` and `medium` give locality, `high` gives street.
   - **Quota.** `DETAIL_WEIGHT.street` set at 2–4x. On Mapbox (about 100x
     BigDataCloud's cost) it also needs a hard monthly street cap, or a heavy
     user could cost more than their subscription.
2. **Extension Location card.** After Phase D device auth (see Extension).
3. **Languages.** Pass the user's locale as BigDataCloud's `localityLanguage`.
   The cache is already keyed by language.
4. **Async bulk geocoding.** When `location_cap_exceeded` shows real demand,
   lift the 1,000-point cap with the async job pipeline that bulk conversion
   deferred.
5. **Edge cache.** Revisit the Cloudflare Cache API if Hyperdrive cache reads
   show up in latency.
