# Offline Country Lookup — Design

Date: 2026-12-08
Status: in progress (built on `feat/offline-country-lookup`; release note to add)
Branch: not started

## Context

Reverse geocoding shipped for Pro on Convert and as a budgeted, city-level
preview on the homepage and the signed-out `/convert`
(`2026-12-01-reverse-geocoding-design.md`). Both call BigDataCloud, so
every answer costs quota or pool units. Everyone else sees the Location row
locked (_"Available on Pro"_): free accounts on `/convert`, and every
account in the extension.

This spec gives location three levels of precision:

| Level  | Answers                    | Who         | Source                    |
| ------ | -------------------------- | ----------- | ------------------------- |
| Low    | the country, sea or ocean  | everyone    | on the device (this spec) |
| Medium | the place (district, city) | Pro         | BigDataCloud (as today)   |
| High   | the street address         | coming soon | a tier above Pro, later   |

This spec builds Low. Medium is the existing Pro lookup, unchanged. High
is named so the levels read in order and leave room for it; nothing for
it is built here.

The homepage preview is retired: the homepage and the signed-out
`/convert` show the country with a badge saying Pro shows more.

A country is far cheaper to answer than a place. On 2026-12-08 we
prototyped offline country lookups (a throwaway, not kept; the numbers in
this spec are its results). It compared country-coder as shipped,
country-coder in a wrapper, and a do-it-yourself Natural Earth lookup. All three were scored
against geoBoundaries CGAZ, an independent dataset that follows US State
Department borders. The tests used 7,127 city centres, 100,000 random
points, and points at set distances from borders and coasts.

A country label also serves the product's main job. When an input is
ambiguous, one reading in _Egypt_ and the other in the _Indian Ocean_ makes
the right order obvious before anyone looks at the map.

## Goals

Every reading names its country, sea or ocean, for every visitor and
account, in the web app and the extension. The answer is worked out on the
device, with no request and no quota.

- **Pro.** Pro lookups use the country while the place loads, and when the
  lookup fails or the limit is reached.
- **Everyone else.** The country comes with an upgrade badge.
- **The homepage preview is retired.** Its endpoint, token, rate limit,
  feature flag and pool are removed, so a visitor's coordinates never
  leave their device.

Non-goals for v1:

- a country column in bulk conversion (see Follow-ups)
- server-side use in the Worker
- regions, states or anything finer than a country
- languages other than English

## Decisions

| Decision         | Choice                                                                                                                                                                            | Rationale                                                                                                                                                                                                                                                                                                                                                                                                    |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Precision levels | **Low:** the country, for everyone, on the device. **Medium:** the place (district, city), Pro, from BigDataCloud. **High:** the street address, in a tier above Pro, coming soon | Agreed 2026-12-08. Each level is its own answer, so BigDataCloud and the country module are not checked against each other. Low never reaches the server, so the API's `LocationDetail` keeps `'locality'` as its only value. `'street'` joins it with the higher tier.                                                                                                                                      |
| Level setting    | A **Location detail** preference: Low, Medium (Pro), High (_"Coming soon"_)                                                                                                       | Users choose how much detail they want. Pro accounts can pick Low to look nothing up and spend no units. Stored in `CoordinatePreferences`, so both apps share it (see Location detail setting).                                                                                                                                                                                                             |
| Falling back     | Medium or High with no result shows **Low's answer**: the sea or ocean at sea, otherwise the country                                                                              | BigDataCloud has no place for open water, and street lookups will have none for most of the world. Low always has an answer, so the row never reads _No named place_.                                                                                                                                                                                                                                        |
| Homepage         | **Country only**, with a gold Pro badge. The BigDataCloud preview is removed                                                                                                      | Agreed 2026-12-08. It also applies to the signed-out `/convert`, which uses the same converter. A visitor's coordinates no longer leave the device, and the 5,000-lookup monthly pool, the token and the rate limiter go with the preview.                                                                                                                                                                   |
| Country source   | **`@rapideditor/country-coder`** from npm, unforked (ISC)                                                                                                                         | Its land borders were the most accurate tested: right 78% of the time 1 km from a border and 87% at 2 km, against 68% and 81% for Natural Earth 10m. It is right for 99.83% of city centres. It handles territories (Puerto Rico, Gibraltar, Svalbard) and enclaves (Baarle-Hertog). It is maintained by the team behind OpenStreetMap's iD and Rapid editors (v6.0.0, November 2026).                       |
| Sea limit        | A 0.1° grid of "land or within 12 nautical miles of it", built from Natural Earth (public domain)                                                                                 | country-coder draws its borders well out to sea. As shipped it names a country for 40% of ocean points, and for 94% of points 50 km offshore. The grid cuts that to points within 12 nautical miles (22.2 km) of land. It is 34 KB gzipped and is read in constant time. A real coastline would do the same job at 300 KB to 1.1 MB.                                                                         |
| Sea names        | Natural Earth marine polygons, simplified to 20 km                                                                                                                                | Answers past the sea limit name the water (_"Mediterranean Sea"_). Only points more than 22 km from land read this layer, so coastline detail is wasted on it. 46 KB gzipped.                                                                                                                                                                                                                                |
| Disputed areas   | The **country in control**, plus a "Disputed" marker whose Chakra Tooltip holds the claim. Exception: **Russian claims are not reflected.** Crimea shows Ukraine                  | Agreed 2026-12-08. Control is OpenStreetMap's "on the ground" rule and country-coder's own behaviour. Claims come from Natural Earth's disputed-areas layer, kept only through a reviewed table in our own wording, which can also override country-coder's country (see Disputed areas). Taiwan, Kosovo, the West Bank and Gaza (Palestine) are not marked disputed. 27 KB gzipped.                         |
| Near a border    | Probe 5 km around the point; if another country turns up, **name both**: _"United States or Mexico"_                                                                              | Agreed 2026-12-08. Measured against geoBoundaries, this catches 94% of wrong answers near borders, and in 94% of those the named neighbour is right. It fires for 3.2% of city centres, and every one sampled was a real border town. It costs 24 extra lookups, about 17 µs.                                                                                                                                |
| No ISO code      | Use country-coder's name with no code: _"Northern Cyprus"_, _"Bir Tawil"_                                                                                                         | Agreed 2026-12-08. `iso1A2Code` returns nothing for these, but country-coder still has a named feature.                                                                                                                                                                                                                                                                                                      |
| Where it runs    | On the device: in the browser and the extension, loaded on first use                                                                                                              | No request, no quota, no abuse surface, and the coordinate never leaves the device. country-coder plus the three layers is about 330 KB gzipped (1.1 MB unpacked). It loads with `import()` the first time a reading needs it, as the projections module does, so pages that show no readings never fetch it. Import takes about 30 ms, because country-coder builds its index then. A lookup is under 1 µs. |
| Country names    | `shortCountryName` (moved to core) for coded countries                                                                                                                            | Pro labels already use it, so _"United Kingdom"_ reads the same in both. country-coder's own names (_"Contiguous United States"_) are used only when there is no code.                                                                                                                                                                                                                                       |
| Layer data       | Generated by `packages/core/scripts/generateCountryLayers.mjs`, committed as JSON                                                                                                 | The precedent is `generateCrsDefinitions.mjs`. The layers change only when Natural Earth releases, so CI does not regenerate them.                                                                                                                                                                                                                                                                           |
| New dependencies | `@rapideditor/country-coder` in `@geoswap/core` (it brings `which-polygon`). Nothing else at runtime                                                                              | The prototype used Flatbush and topojson-client. The shipped layers are small enough for a bounding-box scan and are stored as plain JSON, so neither is needed. mapshaper runs only in the generator, through `npx`, and is not a dependency.                                                                                                                                                               |

### Rejected

- **Our own Natural Earth lookup.** It is 2 to 4 times the size (460 KB to
  1.4 MB), and its land borders are worse at every distance tested. More
  detail doesn't help: 100 m and 2.5 km score within two points of each
  other, so the error is in the data. It also loses enclaves, and it reads
  Svalbard as Norway and French Guiana as France. Its one advantage is a
  real coastline, which allows _"5 km off the coast of Egypt"_ (see
  Follow-ups).
- **A fork of country-coder.** Every fix was made in a wrapper around the
  published package. A fork only helps if we change country-coder's border
  geometry, and replacing that is the rejected option above. A fork would
  also cut us off from upstream fixes.
- **A free API.** BigDataCloud's keyless endpoint forbids pasted coordinates
  and server calls. Public Nominatim allows one request a second. Every
  free tier adds a request and a quota for an answer we can work out
  locally.
- **geoBoundaries CGAZ as the border source.** It has the best borders, and
  it was the reference for the tests. But it is CC BY 4.0, so it needs
  attribution, and it is 400 MB before simplification. Reconsider it only if
  border accuracy becomes the complaint.
- **Cloudflare's `request.cf.country`.** It comes from the visitor's IP
  address, not from the coordinate.

## Data flow

```
reading (lat, lon) changes
  └─ useReadingCountries(readings)          packages/ui, client only
       ├─ first time: import('@geoswap/core/country')   ~330 KB gzipped, cached
       └─ lookupCountry(lat, lon) per reading
            ├─ outside the coastal grid  → { kind: 'water', name: sea name or null }
            ├─ country-coder: code and name (or name only, no ISO code)
            ├─ disputed layer            → { area, claim } or null
            └─ probes 2.5 km and 5 km out → neighbours
  └─ Location row and reading header        (Pro place first, see UI)
```

Parsing stays submit-driven: lookups run when the readings change, never
per keystroke. Nothing is stored. The extension never writes the answer
to `storeSubmitted`.

## Core module

`packages/core/src/country/`, exported as `@geoswap/core/country`. Nothing
else in core imports it, so the main entry stays small.

```ts
export interface DisputedArea {
  name: string // 'East Jerusalem'
  claim: string // 'Administered by Israel, claimed by Palestine'
}

export interface CountryRef {
  code: string | null // ISO 3166-1 alpha-2, territory level ('PR', 'GI')
  name: string // 'Puerto Rico'; shortCountryName for coded countries
}

export type CountryAnswer =
  | (CountryRef & {
      kind: 'country'
      // Other countries within NEAR_BORDER_KM, most probe hits first.
      neighbours: CountryRef[]
      disputed: DisputedArea | null
    })
  | { kind: 'water'; name: string | null } // 'Mediterranean Sea'

// null for a non-finite or out-of-range point. Longitude is wrapped into
// [-180, 180). It never throws.
export function lookupCountry(lat: number, lon: number): CountryAnswer | null

// 'Egypt' | 'United States or Mexico' | 'Mediterranean Sea' | 'Open sea'
export function countryLabel(answer: CountryAnswer): string
```

Lookups take `lat, lon` in that order, as `GeoPoint` and the rest of the
app do. country-coder takes `[lon, lat]` internally.

**`countryLabel`.** A country's name, or a disjunction of the country and
its neighbours from `Intl.ListFormat('en', { type: 'disjunction' })`:
_"United States or Mexico"_, _"Austria, Germany, or Switzerland"_. That is
at most three names, with the answer first. Water gives its name, or
_"Open sea"_ when no marine polygon covers the point.

**Constants**, in `country/constants.ts`:

| Constant             | Value    | Notes                                                    |
| -------------------- | -------- | -------------------------------------------------------- |
| `NEARSHORE_KM`       | `22.224` | 12 nautical miles. Baked into the grid by the generator. |
| `NEAR_BORDER_KM`     | `5`      | Probes at half this and at this.                         |
| `NEAR_BORDER_PROBES` | `12`     | Per ring, so 24 lookups.                                 |
| `MAX_NEIGHBOURS`     | `2`      | Names after the answer itself.                           |

`shortCountryName` and its override table move from
`apps/web/app/lib/geocode/place.ts` to `packages/core/src/country/names.ts`.
`place.ts` imports them from there and keeps its exports, so nothing else
in web changes.

## Layers and generator

`packages/core/scripts/generateCountryLayers.mjs`:

```
node packages/core/scripts/generateCountryLayers.mjs
```

1. Downloads Natural Earth 10m admin-0 countries, disputed areas, marine
   polygons and admin-1 provinces from `nvkelso/natural-earth-vector`,
   pinned to a release tag. The provinces supply the four Ukrainian regions
   (see Disputed areas).
2. **Coastal grid.** Simplifies the countries to 1 km with mapshaper and
   marks each 0.1° cell whose centre is on land or within `NEARSHORE_KM` of
   it. The edge is fuzzy by about 8 km either way, but no island drops out,
   because every island is within half a cell's diagonal of some cell
   centre. It is stored as runs per row: 1,800 rows of column gaps. This
   takes about 20 s.
3. **Seas.** Marine polygons simplified to 20 km. Upper-case ocean names
   are title-cased (_"SOUTHERN OCEAN"_). English names come from `name_en`.
4. **Disputed areas.** Simplified to 500 m. Only features in the reviewed
   tables are kept (see Disputed areas), from the disputed-areas layer and
   the provinces. The generator fails if a table names a feature Natural
   Earth doesn't have, so a Natural Earth rename can't drop a claim
   silently.
5. Writes `src/country/data/{coastalGrid,seas,disputed}.json`. Polygons are
   flat `[lon, lat, …]` rings rounded to 4 decimal places (about 11 m).

Run `npm run format` afterwards. The output is committed; CI does not run
the generator.

## Disputed areas

Natural Earth's disputed-areas layer has 99 features. Its notes read
_"Admin. by Russia; Claimed by Ukraine"_. Some features are whole countries
with no note: Israel, Kosovo and Belize. Used as is, it would mark Tel Aviv
as disputed. Others have lines that have moved since Natural Earth last
drew them: its Donetsk and Luhansk polygons are the 2014 to 2022
separatist-held areas.

So the generator keeps only the features in a reviewed table,
`disputedClaims`, keyed by Natural Earth's `BRK_NAME`, with our own wording.
An entry can also set the country the area shows, overriding
country-coder:

```js
const disputedClaims = {
  Crimea: { claim: 'Occupied by Russia since 2014', country: 'UA' },
  'Jammu and Kashmir': { claim: 'Administered by India, claimed by Pakistan' },
  'W. Sahara': {
    claim: 'Administered by Morocco, claimed by the Sahrawi Republic'
  },
  'N. Cyprus': { claim: 'Self-governing, claimed by Cyprus' },
  'Golan Heights': { claim: 'Administered by Israel, claimed by Syria' },
  'East Jerusalem': { claim: 'Administered by Israel, claimed by Palestine' }
  // …
}
```

`lookupCountry` checks the disputed layer before it names the country, so
an override wins over country-coder. The near-border probes apply it too,
so a point near Crimea's northern edge reads _"Ukraine"_, not _"Ukraine or
Russia"_.

- **The starting list:** the features whose Natural Earth note names who
  administers an area and who claims it.
- **Left out:** whole-country entries with no note, and the decided areas
  below.
- **Reviewed again:** whenever Natural Earth releases.

**Decided 2026-12-08.** country-coder already gives the country each of
these shows, so the only work is the table:

| Area           | Shows          | Disputed badge                                        |
| -------------- | -------------- | ----------------------------------------------------- |
| Taiwan         | Taiwan (TW)    | no                                                    |
| Kosovo         | Kosovo (XK)    | no                                                    |
| West Bank      | Palestine (PS) | no                                                    |
| Gaza           | Palestine (PS) | no                                                    |
| East Jerusalem | Israel (IL)    | yes: _"Administered by Israel, claimed by Palestine"_ |

- **Gaza.** Palestine with no badge, for the same reason as the West Bank.
  It is what country-coder returns, and ISO's PS covers both. Military
  control lines inside Gaza are not followed: they move, no public-domain
  dataset tracks them, and the label would be mapping a front line rather
  than a country.
- **Near the border.** Gaza City reads _"Palestine or Israel"_ and Rafah
  _"Palestine or Egypt"_, like any border town. The 5 km check fires across
  about 40% of the Strip, because it is 6 to 12 km wide, and across about a
  third of the West Bank.

**Russian claims (decided 2026-12-08).** Russian territorial claims are
not reflected in the country shown, and only Crimea carries a Disputed
badge.

| Area                                    | country-coder | Shows        | Disputed badge                         |
| --------------------------------------- | ------------- | ------------ | -------------------------------------- |
| Crimea, including Sevastopol            | Russia        | Ukraine (UA) | yes: _"Occupied by Russia since 2014"_ |
| Donetsk, Luhansk, Zaporizhzhia, Kherson | Ukraine       | Ukraine (UA) | no                                     |
| Abkhazia, South Ossetia                 | Georgia       | Georgia (GE) | no                                     |
| Transnistria                            | Moldova       | Moldova (MD) | no                                     |
| Kuril Islands                           | Russia        | Russia (RU)  | no                                     |

- **Crimea** is the one override. Natural Earth's Crimea polygon covers
  Sevastopol, so one table entry does both.
- **Kuril Islands.** Russia has held them since 1945, and Japan claims the
  southern islands. They show Russia, with no badge.
- **Left out of the table:** Natural Earth's 2014-era Donetsk and Luhansk
  polygons, the breakaway regions and the Kuril Islands. country-coder already shows the
  recognised country for each.
- **Pro labels** come from BigDataCloud as they are, so a Medium lookup in
  Crimea may still name Russia. That's accepted (see Precision levels).

## UI

### Location row

One row, in `ReadingsWorkspace`'s `LocationRow`, which takes the reading's
`CountryAnswer` alongside its `ReadingLocation`. The first matching line
wins:

| Account and state                                           | Row shows                                                     |
| ----------------------------------------------------------- | ------------------------------------------------------------- |
| Pro, Medium, place found                                    | the place label, copyable (as today)                          |
| Pro, Medium, loading                                        | the Low label, muted, while the place loads                   |
| Pro, Medium, no named place                                 | the Low label: the sea or ocean at sea, otherwise the country |
| Pro, Medium, limit reached or unavailable                   | the Low label, copyable, with today's note below it           |
| Pro, Low                                                    | the Low label, copyable; nothing is looked up                 |
| Not Pro: free, signed out (homepage, `/convert`), extension | the Low label, copyable, with the gold Pro badge              |
| The country module still loading (first use only)           | _Looking up…_                                                 |

The "Low label" is `countryLabel`: a country, _"United States or Mexico"_,
or a sea or ocean. **Falling back** is one rule for every level above Low:
when it has no answer, show the next level down that has one. Today that
means Medium falls back to Low. When High arrives, it falls back to
Medium, then Low. Low always answers, so _No named place_ is gone from the
row.

- **Pro badge.** It's the upgrade badge for anyone who isn't Pro. Its
  Chakra Tooltip says _"Pro shows the city"_. It replaces the locked
  skeleton and keeps its upsell.
- **The homepage and the signed-out `/convert`.** Everyone sees the badge,
  Pro accounts included. These pages don't look up the session, and the
  tooltip stays true for Pro: their place lookups are on Convert.
- **Disputed.** A small gray "Disputed" badge sits beside any label for a point
  in a disputed area, whether the label came from the country module or
  from Pro. Its Chakra Tooltip holds the claim. It never uses the `title`
  attribute.
- **Copying.** The copy value is the label alone, never the claim.

### Location detail setting

A new field in `CoordinatePreferences` (`packages/core/src/preferences.ts`):

```ts
export type LocationDetailLevel = 'low' | 'medium' | 'high'
// in CoordinatePreferences:
locationDetail: LocationDetailLevel
```

- **Default and old values.** The default is `'medium'`.
  `normalizeCoordinatePreferences()` turns a missing or unknown value into
  `'medium'`, and `'high'` into `'medium'` until High ships. The web stores
  preferences as `jsonb` in `user_preference`, so no migration is needed.
  The extension stores them through `storeUserSettings`.
- **The level used** is the lower of the setting and what the account
  allows: everyone gets Low, Pro gets Medium. A free account keeps
  `'medium'` stored and sees Low, so upgrading needs no settings change.
- **The control.** A segmented control (Chakra `SegmentGroup`), like the
  precision level beside it, named _"Location detail"_ in a new Location
  section of the shared preferences fields
  (`packages/ui/src/settings/preferencesFields.tsx`):
  - Low: _"Country"_;
  - Medium: _"City"_, with the gold Pro badge for free accounts, which can't
    select it;
  - High: _"Address"_, disabled, marked _"Coming soon"_.
- **Where it applies.** `/convert` and, after Phase D, the extension. The
  section shows only where an app passes `locationDetail`, so the
  extension's settings leave it out until then. Medium is what turns on the
  `/api/reverse-geocode` call. The homepage always shows Low.

### Reading header

`readingTitle` takes the country answer too. In order:

1. a demo reading's hand-written name (unchanged);
2. the Pro place label;
3. the country label;
4. _Reading A_.

So an ambiguous free input reads _"Egypt"_ and _"Indian Ocean"_, not
_"Reading A"_ and _"Reading B"_.

### Web

- **`/convert`, signed in.** Every account gets country answers. The
  `canLocate` branch stays: Pro still calls `/api/reverse-geocode`. The
  `locked` status is replaced by the country row.
- **The homepage and the signed-out `/convert`** (`HeroConverter`). They
  show the country only. The preview is removed:
  - the route `/api/reverse-geocode/preview` (`app/api/reverseGeocodePreview.ts`)
    and `app/lib/geocode/preview.server.ts`, with their tests;
  - `homepagePreviewToken` in the `home.tsx` and `publicConvert.tsx`
    loaders, and the `locationToken` prop through `Hero` and
    `HeroConverter`;
  - `previewLocationUrlFor` and the preview handling in
    `components/converter/readingLocation.ts`;
  - `PREVIEW_DECIMALS`, `PREVIEW_MONTHLY_UNITS` and
    `PREVIEW_TOKEN_TTL_SECONDS` in `geocode/constants.ts`;
  - the pool functions in `geocode/store.server.ts` and
    `reverseGeocode.server.ts`;
  - the `GEOCODE_PREVIEW_LIMITER` binding in `wrangler.jsonc` and
    `workers/app.ts`;
  - the `web-location-preview` flag in `featureFlags.server.ts`. The flag
    is then archived in Flagship.
- **The pool table.** `reverse_geocode_pool_usage` stays for now. Dropping
  it is a destructive migration, so it gets its own small change once the
  removal has deployed.
- **The reverse-geocoding spec.** Its "Web: Homepage preview" section is
  marked superseded by this spec.

### Extension

- **Every account.** `home.tsx` drops the `locked` placeholder and passes
  country answers. Free accounts see the Pro badge. Pro accounts see the
  country without a badge until Phase D brings city lookups.
- **Size.** The extension gains about 1.1 MB unpacked, in its own chunk,
  loaded the first time the popup shows a reading.
- **Permissions.** No new ones: nothing leaves the device.
- **Release notes.** A user-facing line in `packages/core/src/releaseNotes.ts`,
  for example: _"Readings now show their country."_ Not added yet: it goes
  in with the extension version that ships it.

### Shared hook

`useReadingCountries(readings)` in `packages/ui/src/converter/`. It
imports the module on first use and returns
`Partial<Record<Letter, CountryAnswer | 'loading'>>`. It is keyed on the
readings' coordinates, like `useReadingLocations`, so unrelated re-renders
don't redo lookups. On the server it returns `{}`, so SSR output doesn't
change and the labels appear after hydration.

## Bundle and performance

- **One chunk.** The module is a single lazy chunk: country-coder (687 KB
  raw, 221 KB gzipped) plus the three layers (about 110 KB gzipped).
- **Verify Vite's resolution.** country-coder's `browser` export points at
  its IIFE build. `import` is listed earlier in its `exports`, so Vite
  should resolve the ES module. Check the built chunk in both apps.
- **Load cost:** about 30 ms to import, then under 1 µs a lookup. With the
  border probes, a reading costs about 17 µs.
- **What the PR records:** each app's chunk size, and the popup's time to
  first label on a cold start.

## Privacy and licensing

- **Privacy.** Coordinates are never sent anywhere for the country. With
  the preview gone, only Pro place lookups reach BigDataCloud.
  - The privacy policy (`components/legal/privacyPolicy.ts`) drops its
    "Homepage place preview" paragraph, along with the IP-based rate limit
    it describes.
  - It may add that the country is worked out on the device.
  - The policy's "last updated" date changes with it.
- **Licensing.** country-coder is ISC, so keep its licence notice with the
  bundled code. Natural Earth is public domain and needs no attribution.

## Modules

| File                                                                                                                                           | Responsibility                                                                                       |
| ---------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `packages/core/scripts/generateCountryLayers.mjs`                                                                                              | Downloads Natural Earth, builds the coastal grid, seas and reviewed disputed layer, writes the JSON. |
| `packages/core/src/country/data/*.json`                                                                                                        | Generated layers (committed).                                                                        |
| `packages/core/src/country/layers.ts`                                                                                                          | Decodes the run grid and polygon layers; `inCoastalZone`, `seaAt`, `disputedAt`.                     |
| `packages/core/src/country/lookupCountry.ts`                                                                                                   | `lookupCountry`: grid, then country-coder, then disputed and near-border probes.                     |
| `packages/core/src/country/countryLabel.ts`                                                                                                    | `countryLabel`.                                                                                      |
| `packages/core/src/country/names.ts`                                                                                                           | `shortCountryName` and overrides, moved from web.                                                    |
| `packages/core/src/country/index.ts`                                                                                                           | Barrel; `@geoswap/core/country` in `package.json` `exports`.                                         |
| `packages/core/src/preferences.ts`                                                                                                             | `locationDetail`, its default and normalization.                                                     |
| `packages/ui/src/settings/preferencesFields.tsx`                                                                                               | The _Location detail_ select, with Pro badge and _Coming soon_.                                      |
| `packages/ui/src/converter/useReadingCountries.ts`                                                                                             | The lazy-loading hook.                                                                               |
| `packages/ui/src/converter/readingsWorkspace.tsx`                                                                                              | `LocationRow` precedence, Disputed and Pro badges, `readingTitle`.                                   |
| `packages/ui/src/converter/readingLocation.ts`                                                                                                 | `locked` status removed; row text helpers take the country.                                          |
| `apps/web/app/lib/geocode/place.ts`                                                                                                            | Imports `shortCountryName` from core.                                                                |
| `apps/web/app/views/convert.tsx`                                                                                                               | Country answers for every account; Pro place lookups unchanged.                                      |
| `apps/web/app/components/landing/*`, `views/home.tsx`, `views/publicConvert.tsx`                                                               | Country only; the preview token and `locationToken` prop removed.                                    |
| `apps/web/app/api/reverseGeocodePreview.ts`, `lib/geocode/preview.server.ts`                                                                   | Deleted, with their tests and route.                                                                 |
| `apps/web/app/lib/geocode/{constants,store.server,reverseGeocode.server}.ts`, `lib/featureFlags.server.ts`, `wrangler.jsonc`, `workers/app.ts` | Preview constants, pool functions, flag and rate-limit binding removed.                              |
| `apps/web/app/components/legal/privacyPolicy.ts`                                                                                               | The homepage preview paragraph removed.                                                              |
| `apps/extension/src/router/views/home.tsx`                                                                                                     | Country answers for every account.                                                                   |

## Testing

Vitest, with no network. The prototype's evaluation against geoBoundaries
(about 400 MB) is not part of the suite. Its numbers are the baseline
recorded above.

- **`lookupCountry`**, with fixture points and the expected answer:
  - land: Cairo EG, Taipei TW, Pristina XK;
  - territories: Gibraltar GI, San Juan PR, Hong Kong HK, Nuuk GL,
    Longyearbyen SJ, Cayenne GF;
  - enclave: Baarle-Hertog BE;
  - near the coast: 5 km off Alexandria is EG;
  - at sea: 150 km north of Egypt, Null Island and the mid-Atlantic are
    water with a sea name;
  - remote islands: Bermuda BM, Tristan da Cunha SH;
  - disputed: Simferopol and Sevastopol are UA with _"Occupied by Russia
    since 2014"_, and Laayoune is MA with the Western Sahara claim;
  - Russian claims: Donetsk, Mariupol and Kherson are UA, Sukhumi is GE
    and Tiraspol is MD, each with no claim. A point 3 km north of Crimea's
    border has no neighbours;
  - not disputed: Taipei TW, Pristina XK, Ramallah PS, Gaza City PS, Tel
    Aviv IL, each with no claim;
  - East Jerusalem's Old City is IL with the Palestine claim;
  - no code: Kyrenia is _"Northern Cyprus"_ with no code;
  - near borders: San Ysidro is US with neighbour MX, and the middle of
    Kansas has no neighbours;
  - bad input: NaN, latitude 91, and longitude 540 (wrapped).
- **Preferences**: `locationDetail` defaults to `'medium'`; missing,
  unknown and `'high'` values normalize to `'medium'`; the level used is
  Low for free accounts and the setting for Pro.
- **Falling back**: Medium with no place shows the sea name at sea and the
  country on land.
- **`countryLabel`**: one, two and three names; water with and without a
  name.
- **Layers**: decoding the run grid at row and column edges (±180, ±90),
  and the bounding-box scan.
- **Generator**: it refuses a `disputedClaims` key with no matching
  feature. This is tested on a small fixture, not the real download.
- **`shortCountryName`**: the existing web tests move with it.
- **UI**: `readingTitle` order and the `LocationRow` rows in the table
  above, as pure functions. Free accounts on `/convert` make no location
  request, as today.
- **Homepage and signed-out `/convert`**: no location request at all, and
  the loaders no longer issue a token. The `publicConvert` test drops its
  token case.
- **Removal**: nothing imports the preview modules, and `routes.ts` has no
  preview route.

## Verification

- `./script/test` green.
- **`./script/server web`, signed out, on the homepage and `/convert`:**
  - `32.545, -117.03`: the Location row and the header read _"United States
    or Mexico"_.
  - `44.95, 34.1` (Simferopol): _"Ukraine"_ with a Disputed badge; its
    tooltip reads _"Occupied by Russia since 2014"_.
  - `48.0, 37.8` (Donetsk): _"Ukraine"_, with no badge.
  - `33.0, 27.5`: _"Mediterranean Sea"_.
  - An ambiguous input shows a country or sea on each reading.
  - Each row has the gold Pro badge, and its tooltip reads _"Pro shows
    the city"_.
  - `31.5017, 34.4667` (Gaza City): _"Palestine or Israel"_, with no
    Disputed badge.
  - The network panel shows no location request and no
    `/api/reverse-geocode/preview`, and the country chunk loads once.
- **Signed in as Pro:** the row shows the country, then the place.
  - `0, -140` shows the ocean's name, not _No named place_.
  - With `BIGDATACLOUD_API_KEY` removed, it shows the country with
    _Location unavailable_.
  - With Location detail set to Low, the network panel shows no
    `/api/reverse-geocode` request and `units` doesn't move.
  - The settings select shows High as _Coming soon_, and it can't be
    chosen.
- **Extension (`./script/server extension`):** the popup shows the country
  for a free account. Record the chunk size and the time to the first
  label.
- **Screenshots** of each row state for the PR, light and dark.

## Open questions

None. All decisions were made on 2026-12-08.

## Follow-ups

1. **High precision: street addresses.** A plan tier above Pro, not a Pro
   setting. That supersedes the reverse-geocoding spec's follow-up 1, which
   put street level inside Pro behind a preference and a 2–4x unit weight.
   The provider candidates stand: Mapbox Permanent or a self-hosted
   open-geocode, behind `geocoderFor`. Until then High sits in the
   Location detail select as _"Coming soon"_. When it ships, it falls back
   to Medium, then Low.
2. **Country column in bulk.** Triggered when the bulk location column
   (reverse geocoding, Web: Bulk) is built. It would be a free `country`
   column with no quota and no 1,000-point cap, run in the Worker. That
   needs the module to import in Workers, where 30 ms at cold start is
   acceptable.
3. **"Off the coast of" wording.** Add Natural Earth's coastline at 2.5 km
   for points inside the coastal grid, so the label can say _"5 km off
   Egypt, Mediterranean Sea"_. That is about 300 KB more gzipped: a
   point inside the grid but outside the coastline takes the nearest
   country edge within 12 nautical miles.
4. **Point-of-view borders.** Natural Earth publishes country-specific
   views of disputed areas. Revisit if users in a country ask for their
   own government's borders.
5. **Better borders.** If border accuracy becomes the complaint, the
   geoBoundaries source with attribution, or shorter probe radii for Pro.
