# Extension Release Automation — Design

**Date:** 2026-07-22
**Status:** Approved

## Problem

Releasing the browser extension currently requires manually bumping
`apps/extension/package.json`, then creating and pushing a matching
`extension-v*` tag. The two steps must agree but nothing enforces it, and the
tag-version check in `deploy-extension.yml` runs *after* `npm ci`, typecheck,
and tests — so a mismatch wastes several minutes before failing.

## Goal

Release from the GitHub Actions UI with one click: pick `patch` / `minor` /
`major`, and the version bump, commit, tag, and store submission all happen
automatically. Version and tag can never disagree because both derive from a
single `npm version` invocation.

## Constraints

- Pushes made with the built-in `GITHUB_TOKEN` do not trigger other workflows,
  so the release workflow cannot rely on the `extension-v*` tag-push trigger
  firing. It must explicitly dispatch the deploy workflow instead. This avoids
  managing a PAT or deploy key.
- `main` has no branch protection, so CI can push to it directly.

## Design

### New workflow: `.github/workflows/release-extension.yml`

- **Trigger:** `workflow_dispatch` with two inputs:
  - `bump` — choice of `patch`, `minor`, `major`; default `patch`.
  - `version` — optional string. When set, this exact version is used instead
    of bumping (escape hatch for resyncing after a store-UI rollback; see
    Rollbacks below). Ignores `bump` when present.
- **Permissions:** `contents: write` (push commit + tag), `actions: write`
  (dispatch the deploy workflow).
- **Steps (single job, runs on `main`):**
  1. Checkout `main`.
  2. In `apps/extension`: `npm version <version> --no-git-tag-version` if an
     explicit `version` input was given, otherwise
     `npm version <bump> --no-git-tag-version`; capture the new version.
  3. Configure the git author as the github-actions bot, commit
     `release: extension v<version>`, tag `extension-v<version>`, push the
     commit and the tag.
  4. `gh workflow run deploy-extension.yml --ref extension-v<version>`.
- Reuses the `deploy-extension` concurrency group so a release and a manual
  deploy cannot interleave.

### Changes to `.github/workflows/deploy-extension.yml`

- Move the "Check tag matches extension version" step to immediately after
  checkout, before `npm ci`, so a mismatched hand-pushed tag fails in seconds
  rather than minutes. The check is unchanged otherwise and remains a safety
  net for manual tags.
- Everything else stays as-is: the tag-push trigger still works for manual
  tagging, and the existing `dry-run` dispatch input remains the way to
  validate store credentials. Dry-run deliberately does not exist on the
  release workflow — a credential test should not create a version-bump commit.

## Rollbacks

Both Chrome Web Store and Mozilla Add-ons require every upload to carry a
version strictly greater than the currently live one, so a store-side rollback
publishes old code under a *new* version number and leaves the repo behind the
store.

- **Normal path — roll forward through the pipeline.** Do not use the store
  rollback UI. Instead, `git revert` the offending change on `main` and run
  the release workflow with a `patch` bump. The old code ships under the next
  version and repo and store stay in sync by construction.
- **Emergency path — store UI, then resync.** If the store rollback UI was
  used (e.g., live jumped to `1.0.5` while the repo is at `1.0.4`), dispatch
  the next release with the explicit `version` input set to a number above the
  live one (`1.0.6`). This restores sync in one release.

## Failure handling

If the deploy fails after the tag is pushed (store API error, flaky test), the
commit and tag are already correct. Recovery is re-running the deploy workflow
against that tag from the Actions UI. No rollback or cleanup is needed.

If only the release workflow's final dispatch step fails (e.g. a transient
API error), do not re-run the release job — a re-run would bump the version
a second time. Instead dispatch the deploy manually:
`gh workflow run deploy-extension.yml --ref extension-v<version>`.

## Testing

1. Dispatch `deploy-extension.yml` with `dry-run` to confirm the reordered
   check did not break the deploy path.
2. Run `release-extension.yml` with `patch` and watch it chain into a real
   deploy end to end.
