# GeoSwap Pro Features Foundation — Stack & Implementation Plan

> Historical plan: the Neon-specific database decision below was superseded on
> 2026-07-10 by PlanetScale Postgres through Cloudflare Hyperdrive. See
> `docs/architecture.md` for the implemented architecture.

## Status (2026-07-28)

| Phase | State |
|---|---|
| A — Database foundation | **Done.** `packages/db` + Hyperdrive/PlanetScale, migration `0000`, CI migrate step. |
| B — Auth (better-auth) | **Done, flagged off in production.** Email/password + Google, `oAuthProxy` for previews, login/signup/account views, all behind the Flagship `web-auth` flag. |
| Bulk conversion | **Next.** Was roadmap item 1; promoted ahead of Phases C and D. |
| C — Subscriptions (Stripe) | Deferred until bulk conversion ships. |
| D — Entitlements + extension auth | Deferred until after C. |

**Reorder decision (2026-07-28):** phases run
**bulk conversion → C → D**, not C → D → features. Nothing pro-gated exists
today — one component reads `isPro` (`apps/extension/src/components/results/resultColumn.tsx`)
— so Phase C would build checkout for a product that does not exist and Phase D
would wire the extension to an entitlement that gates nothing. Build the thing
worth paying for first, sell it second.

**Interim entitlement:** bulk conversion ships gated by `requirePro`, but
`isPro` resolves from a manual beta allowlist/column rather than Stripe. Phase C
swaps the source of truth to the plugin's `subscription` table; the
`requirePro` call sites do not change. Keep `isProSubscription` and the
`requirePro`/`requireUser` helpers (Phase D.1) shaped as planned so the swap is
one function body.

**Auth flag stays OFF in production** until there is a pro feature worth turning
it on for — i.e. until bulk conversion is ready to expose. Accounts remain
available locally and on preview deploys for development and dogfooding. This
supersedes any earlier "flip the flag first" step.

**Still blocking a public paid launch** (not blocking bulk conversion): no email
provider for verification/password reset (open item 4 below).

## Context

GeoSwap's pro features (reverse geocoding, bulk conversion, synced history, etc. — enumerated in AGENTS.md) are all placeholders today: the web app is a static landing + client-side converter on Cloudflare Workers with **zero backend state** (no bindings, no auth, no actions), and the extension's `useIsProAccount` hook is a stub that returns a DEV-only settings flag. Before any pro feature can ship, we need the foundation: a database, auth, subscriptions, and a canonical pro-entitlement check reachable from both the web app and the extension.

**Decided stack** (confirmed with user, driven by the existing Cloudflare Workers deployment):

| Layer | Choice | Why |
|---|---|---|
| Database | **Neon** serverless Postgres | Purpose-built HTTP driver for Workers; PostGIS available as standard extension; scale-to-zero free tier |
| Object storage | **Cloudflare R2** (deferred until bulk conversion) | Native Worker binding, zero egress, no credentials |
| ORM | **Drizzle** + drizzle-kit migrations | Works on Workers with the Neon driver; better-auth's schema generation targets it; native PostGIS geometry type |
| Auth | **better-auth**, self-hosted | Runs on the Worker, sessions in our Postgres via Drizzle adapter, bearer-token support for extension auth, free |
| Payments | **Stripe** via `@better-auth/stripe` plugin | Checkout, customer portal, webhook handling, and a `subscription` table kept in sync automatically |
| Reverse geocoding (later) | **BigDataCloud** server-side API | No batch endpoint exists — bulk = server-side loop; 50k free req/month, then $19.95/mo per 500k |
| API surface | React Router 7 resource routes in `apps/web` | Already framework mode + SSR on Workers; `app/api/health.ts` is the pattern to copy |

Key architectural choices:
- **Canonical origin: `https://geoswap.io`** (already pointed at the `geoswap-web` Worker) — used for `BETTER_AUTH_URL`, cookies, Google OAuth redirect URIs, and the extension's default `WXT_API_BASE`.
- **DB code lives in `apps/web`** (not a new `packages/db` or `apps/backend`) — the API *is* the web app's Worker (React Router resource routes), so there is no second service; only the web worker touches the DB and the extension talks HTTP. Matches the repo's minimal-structure rule. If a second server-side consumer appears later (e.g. a Queue consumer Worker for big bulk jobs), extracting `database/` + `db.server.ts` into `packages/db` is mechanical.
- **Neon HTTP driver** (`drizzle-orm/neon-http`), not Hyperdrive — zero new bindings, PR previews work with nothing extra, and Hyperdrive is a drop-in swap later if latency matters.
- **Extension auth = bearer tokens + better-auth device-authorization flow** — zero new extension permissions (currently only `storage`; adding permissions triggers store re-review). Token stored in `local:` WXT storage (never `sync:`).

---

## Phase A — Database foundation

New deps (apps/web): `drizzle-orm`, `@neondatabase/serverless`; dev: `drizzle-kit`.

1. `apps/web/database/schema.ts` — barrel re-exporting auth schema + future app tables. Directory sits beside `app/` and `workers/`; add to `tsconfig.json` include.
2. `apps/web/app/lib/db.server.ts` — `createDb(env)` using `drizzle(neon(env.DATABASE_URL), { schema })`. Cheap per-request construction; no memoization.
3. `apps/web/drizzle.config.ts` — schema `./database/schema.ts`, out `./database/migrations`, dialect postgresql. Loads `DATABASE_URL` via `import 'dotenv/config'` (standard Drizzle tutorial pattern).
4. `apps/web/workers/app.ts` — replace `type Env = Record<string, never>` with a real `interface Env { DATABASE_URL: string; BETTER_AUTH_SECRET: string; BETTER_AUTH_URL: string; STRIPE_SECRET_KEY: string; STRIPE_WEBHOOK_SECRET: string; STRIPE_PRICE_PRO_MONTHLY: string; STRIPE_PRICE_PRO_ANNUAL: string; GOOGLE_CLIENT_ID: string; GOOGLE_CLIENT_SECRET: string }`. The existing `CloudflareEnvironment extends Env` + `@react-router/cloudflare` augmentation flows types into `context.cloudflare.env`.
5. Secrets: `apps/web/.env` (already gitignored; wrangler/the Cloudflare vite plugin load `.env` next to `wrangler.jsonc` as Worker bindings, and dotenv covers drizzle-kit) + committed `apps/web/.env.example`. Production via `wrangler secret put`; non-sensitive values (`BETTER_AUTH_URL=https://geoswap.io`, price IDs) as `vars` in `wrangler.jsonc`.
6. Scripts in `apps/web/package.json`: `db:generate`, `db:migrate`, `db:studio`.
7. Extend `apps/web/app/api/health.ts` with an optional DB ping (`?db=1`) for smoke-testing.
8. CI (`.github/workflows/deploy-web.yml`): add `Run database migrations` step after tests/build, **before** `wrangler deploy`, only on push to main, with `DATABASE_URL` GitHub secret (Neon **direct/unpooled** URL). Convention: migrations must be backward-compatible with the deployed worker (additive first). PR previews do NOT migrate (they share prod DB — acceptable for now; Neon branching later if needed).

**Ship:** worker talking to Neon.

## Phase B — Auth (better-auth)

New deps: `better-auth`.

1. `apps/web/app/lib/auth.server.ts` — `createAuth(env)` factory with per-isolate memoization (env only exists per-request on Workers). Config: `drizzleAdapter(createDb(env), { provider: 'pg' })`, `baseURL: env.BETTER_AUTH_URL`, `secret`, `emailAndPassword: { enabled: true }`, `socialProviders.google`, plugins: `stripe(...)` (Phase C), `bearer()`, `deviceAuthorization()` (Phase D), `trustedOrigins` for prod origin + localhost:5174. Configure long rolling session expiry (~30d) so extension re-auth is rare.
2. Schema: `npx @better-auth/cli generate` **with all plugins configured** (stripe + device-auth add tables) → commit `apps/web/database/auth-schema.ts` → `db:generate` → commit migration.
3. Mount: `apps/web/app/routes.ts` add `route('/api/auth/*', 'api/auth.ts')`; the file exports loader + action both delegating to `createAuth(context.cloudflare.env).handler(request)`.
4. `apps/web/app/lib/auth-client.ts` — `createAuthClient` from `better-auth/react` + `stripeClient({ subscription: true })`.
5. `apps/web/app/lib/session.server.ts` — `getSession(request, context)` helper for loaders.
6. Minimal views (Chakra v3 + @tanstack/react-form, matching existing form patterns): `app/views/login.tsx`, `app/views/signup.tsx`, `app/views/account.tsx` (session info, subscription status, sign out, billing portal, "Connect extension" entry). Register in `routes.ts`. Implemented 2026-07-12; the billing portal and extension connection remain explicit coming-soon entries until Phases C and D.

**Ship:** register/sign-in on the web app.

## Phase C — Subscriptions (Stripe)

> Deferred: runs **after** bulk conversion ships. See Status above.

New deps: `@better-auth/stripe`, `stripe`.

1. Stripe plugin in `auth.server.ts`: `new Stripe(env.STRIPE_SECRET_KEY, { httpClient: Stripe.createFetchHttpClient() })` (required on Workers), `createCustomerOnSignUp: true`, one plan `pro` with `priceId` (monthly) + `annualDiscountPriceId`.
2. Webhook: plugin registers `POST /api/auth/stripe/webhook` inside the existing catch-all — no new route file. Configure endpoint in Stripe dashboard; local dev via `stripe listen --forward-to localhost:5174/api/auth/stripe/webhook`.
3. `app/views/pro.tsx` pricing page (`route('/pro', ...)`) → `authClient.subscription.upgrade({ plan: 'pro', annual, successUrl, cancelUrl })`; portal from account page via `authClient.subscription.billingPortal()`.
4. **isPro source of truth:** plugin's `subscription` table, status `active` or `trialing`. Never a client flag.

**Ship:** users can subscribe and manage billing.

## Phase D — Entitlements + extension auth

> Deferred: runs after Phase C. Item 1 (`entitlements.server.ts`) lands early
> with bulk conversion, backed by the manual beta allowlist instead of the
> `subscription` table.

1. `apps/web/app/lib/entitlements.server.ts`:
   - `isProSubscription(s)` — pure predicate (`plan === 'pro' && status in {active, trialing}`); unit-test in `entitlements.test.ts` (fits existing `app/**/*.test.ts` vitest include, node env).
   - `getEntitlements(request, context)` → `{ user, isPro }` via `getSession` + `auth.api.listActiveSubscriptions`.
   - `requireUser` / `requirePro` — throw `Response` (401 / 403 with `{ error: { code: 'pro_required' } }` JSON) so loaders/actions short-circuit; shared error shape for web + extension.
2. `apps/web/app/api/me.ts` (`route('/api/me', ...)`) — `{ authenticated, user, isPro }`; works with cookie (web) or `Authorization: Bearer` (extension).
3. CORS: `app/lib/cors.server.ts` `withCors` helper — `Access-Control-Allow-Origin: *` (no credentials; safe for token-auth'd endpoints, and Firefox's random per-install extension origins make `*` the only workable value). Apply ONLY to device-flow paths + `/api/me`; cookie-carrying auth endpoints stay same-origin.
4. Extension device flow (zero new permissions):
   - Pro view "Sign in" → POST `/api/auth/device/code` → open tab to `<web>/device?user_code=...` (new web view where a logged-in user approves) → poll `/api/auth/device/token` → store token in new WXT item `storeAuthToken` (**`local:` scope**) in `apps/extension/src/utils/storage.ts`.
   - `apps/extension/src/utils/api.ts` — `fetchMe(token)` against `import.meta.env.WXT_API_BASE` (default prod URL).
   - New `useAccount()` hook — reads token, fetches `/api/me`, caches result + fetchedAt in `local:` storage (refresh on popup open, tolerate offline via cache).
   - `apps/extension/src/hooks/useIsProAccount.ts` — becomes `useAccount().isPro`, keeping the DEV-only `enableProMode` fallback so local extension dev needs no backend.
   - `apps/extension/src/router/views/pro.tsx` — sign-in/connect UI, subscription status, sign-out (clears token).
5. Firefox manifest: update `data_collection_permissions` in `wxt.config.ts` (auth introduces account-data transmission) + store listing copy — coordinate with an extension release.

**Ship:** extension shows real pro status. Until the protected-route middleware roadmap item below is justified, the gating convention for every pro loader/action is a first-line `await requirePro(request, context)` call documented in AGENTS.md.

---

## Feature roadmap (in order)

1. **Bulk conversion** — runs **before** Phases C and D; spec pending. Pure
   leverage on `packages/core`, no third-party API. Gated by `requirePro`
   against the interim beta allowlist. Add R2 binding (`r2_buckets` in wrangler.jsonc) + jobs/quota table; `POST /api/convert/bulk` action (requirePro) accepts CSV/GeoJSON → stream rows through `parseUniversal` with a row cap (~10k) → result CSV to R2 → keyed download route. Rows/month quota checked in the action.
2. **Reverse geocoding**: `GET /api/geocode/reverse?lat&lon` proxy (requirePro) → BigDataCloud; cache in Postgres keyed by rounded (~4dp) lat/lon to stretch the 50k/mo free tier + Cloudflare Cache API for hot entries; per-user daily quota. Surfaces locality in extension + web results UI.
3. **Saved/synced history**: `history` table + `/api/history` CRUD routes; extension writes on submit via bearer fetch (offline-tolerant queue in `local:` storage), history views in extension and web account.
4. **Protected-route middleware migration**: keep explicit `requireUser` / `requirePro` guards while only a few routes need protection. Once billing, history, bulk conversion, and other authenticated web surfaces form a real protected subtree, update to the latest React Router v8, group those routes under a protected layout, and add server middleware that resolves the Better Auth session once and stores the user in typed route context. Keep `/login`, `/signup`, and `/api/auth/*` outside that subtree; do not rely on `clientMiddleware` for authorization. Protected routes should retain loaders/actions so client navigations still reach the server middleware.
5. **Additional output formats + alternate projections**: pure `packages/core` work (proj4js dep, new converters + Vitest per the parser skill); gated client-side by `isPro` in both apps.
6. **Interactive map mode + on-page popover**: extension-side. Map mode is popup-internal (MapLibre already present) and cheap; the popover needs a content script + new host permissions — the costly-permission event, so batch with any other manifest changes and schedule last.

## Verification

- **Phase A**: `npm run db:up` (local Postgres + Neon HTTP proxy via `apps/web/docker-compose.yml`), `npm run dev:web`, hit `/api/health?db=1` → DB ping ok. `npm run typecheck && npm test`.
- **Phase B**: sign up + sign in through the real UI locally (against the docker-compose local Postgres); confirm session row in DB via `db:studio`; `getSession` returns user in a loader.
- **Phase C**: Stripe test mode end-to-end — checkout with test card via `/pro`, `stripe listen` forwarding webhooks, confirm `subscription` row goes `active`, portal cancel flows back to inactive.
- **Phase D**: run extension via `npm run dev:extension` with `WXT_API_BASE` at the local web app; full device flow (sign in from Pro view → approve in web tab → `useIsProAccount` true); `entitlements.test.ts` unit tests; `requirePro` returns 401/403 correctly via curl with/without bearer token.
- CI: green typecheck/test/build on PR; migration step runs on main merge.

## Risks / open items

1. **`deviceAuthorization` plugin availability** in the installed better-auth version — verify at install; fallback: hand-rolled pairing-code table (~100 LOC, same UX shape) minting a bearer session via better-auth's adapter.
2. **Stripe on Workers**: needs `createFetchHttpClient()`; verify `@better-auth/stripe` uses async (SubtleCrypto) webhook verification.
3. ~~Canonical prod origin~~ — resolved: `https://geoswap.io` (already routed to the Worker). Google OAuth redirect URIs needed for `https://geoswap.io` and `http://localhost:5174`.
4. **Email verification / password reset** need an email provider (e.g. Resend) — out of foundation scope; decide before public paid launch. Not a blocker for bulk conversion, since the `web-auth` flag stays off in production until then.
5. **PR previews share prod DB/secrets**; migrate-before-deploy demands additive migrations. Neon branching is the later fix.
6. **Neon HTTP latency** (1–2 round trips per session lookup) — fine now; Hyperdrive or better-auth `secondaryStorage` (KV session cache) are drop-in later.
7. **PostGIS**: not needed by the foundation; enable the extension on Neon when reverse-geocode caching or spatial history queries want it.
