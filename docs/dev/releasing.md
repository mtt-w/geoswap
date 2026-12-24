# Releasing

For maintainers. Contributors don't need any of this.

## npm package

`packages/core/` releases via **Package: Release** (`.github/workflows/release-package.yml`),
which bumps `packages/core/package.json`, syncs the lockfile, tags
`geoswap-v<version>`, pushes, and dispatches **Package: Publish**
(`.github/workflows/publish-package.yml`).

Publishing uses npm's
[trusted publishing](https://docs.npmjs.com/trusted-publishers), so there's no
npm token to store. The package's Trusted Publisher setting on npm names this
repository and `publish-package.yml`, with `npm publish` allowed. npm drops a new
setting that hasn't published within two days, so add it just before a release.

Before a release, add its entry to `packages/core/CHANGELOG.md`.

## Web app

The web app deploys to Cloudflare Workers via GitHub Actions
(`.github/workflows/deploy-web.yml`):

- Pushes to `main` deploy with `wrangler deploy`.
- Same-repository pull requests upload a preview version with
  `wrangler versions upload` and post the preview URL as a PR comment. Previews
  never affect production traffic, and fork PRs skip the deploy job cleanly.

The workflow needs these GitHub Actions repository secrets:

- `CLOUDFLARE_API_TOKEN` — an account token created from the "Edit Cloudflare
  Workers" template.
- `CLOUDFLARE_ACCOUNT_ID`.

To deploy manually from a local checkout:

```bash
npx wrangler login
npm run deploy:web
```

## Browser extension

The extension releases through two workflows:

- **Extension: Release** (`.github/workflows/release-extension.yml`) — the
  normal path. Run it from the Actions tab and pick `patch`, `minor`, or
  `major` (or supply an explicit version to resync after a store-side
  rollback). It bumps `apps/extension/package.json`, syncs the lockfile,
  commits, tags `extension-v<version>`, pushes, and dispatches the deploy —
  the version and tag can never disagree. CLI equivalent:
  `gh workflow run release-extension.yml -f bump=patch`.
- **Extension: Build & Submit** (`.github/workflows/deploy-extension.yml`) —
  the machinery: builds, tests, and submits to Chrome and Firefox. Normally
  triggered by the release workflow, but also runs on a manually pushed
  `extension-v*` tag (which must match the package version — mismatches fail
  within seconds). Re-run it against an existing tag to retry a failed
  deploy; run it with `dry-run` to validate both store credentials without
  uploading.

Before a `minor` or `major` release, add its entry to
`packages/ui/src/releaseNotes/index.ts`: the extension's tests fail without it,
and the entry is what users see in "What's new" and on `/changelog`. Release
with the bump type rather than editing the version by hand: the release
workflow sets it.

To roll back a release, roll forward: `git revert` the bad change and release
a `patch`. Avoid the stores' rollback UI — it publishes a new version number
the repo doesn't know about; if that happens, resync by releasing with an
explicit version above the live one.

The extension workflows need the repository variables
`CHROME_API_VERSION` (`v2`), `CHROME_EXTENSION_ID`, `CHROME_PUBLISHER_ID`,
`CHROME_SERVICE_ACCOUNT_CLIENT_EMAIL`, `FIREFOX_EXTENSION_ID`, and
`FIREFOX_JWT_ISSUER`, plus the repository secrets
`CHROME_SERVICE_ACCOUNT_PRIVATE_KEY` and `FIREFOX_JWT_SECRET`.

Chrome uploads use the Chrome Web Store API v2 as a Google Cloud service
account, `geoswap-cws-publish` in the GeoSwap Publishing project. The account
must stay listed under Service account in the store's developer dashboard
settings. `CHROME_SERVICE_ACCOUNT_PRIVATE_KEY` holds the `private_key` from its
JSON key, with real line breaks. To replace the key, add a new one on the
service account's Keys tab, update the secret, then delete the old key.
