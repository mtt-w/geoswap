# Extension Release Automation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** One-click extension releases from the GitHub Actions UI — a new `release-extension.yml` workflow bumps the version, commits, tags, pushes, and dispatches the existing deploy workflow; the deploy workflow's tag-version check moves to the top so mismatches fail in seconds.

**Architecture:** Two workflows chained by explicit dispatch. `release-extension.yml` (new, `workflow_dispatch`) derives the version and tag from a single `npm version` call so they can never disagree, then runs `gh workflow run deploy-extension.yml --ref <new-tag>` — explicit dispatch is required because pushes made with the built-in `GITHUB_TOKEN` do not trigger other workflows. `deploy-extension.yml` is unchanged except the tag check is reordered to run before `npm ci`/tests.

**Tech Stack:** GitHub Actions, npm workspaces, `gh` CLI (preinstalled on runners).

**Spec:** `docs/superpowers/specs/2026-07-22-extension-release-automation-design.md`

## Global Constraints

- Tag format is `extension-v<semver>` (e.g. `extension-v1.0.4`), matching `apps/extension/package.json` `version` exactly.
- Node version in workflows is `22.22.2` (matches existing `deploy-extension.yml`).
- The root `package-lock.json` records the extension version (`packages["apps/extension"].version`); any version bump MUST also update the lockfile or the deploy job's `npm ci` fails.
- `main` has no branch protection; the workflow pushes to it directly with the default `GITHUB_TOKEN` (`contents: write`).
- Repo is `designmatty/geoswap`; workflows live in `.github/workflows/`.

---

### Task 1: Fail-fast tag check in deploy-extension.yml

**Files:**

- Modify: `.github/workflows/deploy-extension.yml` (move step currently at lines 38–46)

**Interfaces:**

- Consumes: nothing from other tasks.
- Produces: `deploy-extension.yml` whose "Check tag matches extension version" step runs immediately after checkout, before `setup-node`/`npm ci`/tests. Task 3 verifies this file end to end.

- [ ] **Step 1: Move the check step**

In `.github/workflows/deploy-extension.yml`, the `build` job's steps currently run in this order: checkout → setup-node → `npm ci` → typecheck → test → tag check → zips. Move the tag-check step so it is the **second** step, directly after `uses: actions/checkout@v6`. The step body is unchanged (`node` is preinstalled on `ubuntu-latest`, so it works before `setup-node`). The resulting start of the `build` job:

```yaml
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v6

      - name: Check tag matches extension version
        if: github.ref_type == 'tag'
        run: |
          PKG_VERSION=$(node -p "require('./apps/extension/package.json').version")
          TAG_VERSION="${GITHUB_REF_NAME#extension-v}"
          if [ "$PKG_VERSION" != "$TAG_VERSION" ]; then
            echo "Tag version ($TAG_VERSION) does not match apps/extension version ($PKG_VERSION)" >&2
            exit 1
          fi

      - uses: actions/setup-node@v6
        with:
          node-version: '22.22.2'
          cache: npm

      - run: npm ci

      - run: npm run typecheck

      - run: npm test
```

The remaining steps (`zip:extension`, `zip:extension:firefox`, artifact upload) and the `submit-chrome` / `submit-firefox` jobs stay exactly as they are.

- [ ] **Step 2: Validate the YAML parses and the order is correct**

Run:

```bash
python3 - <<'EOF'
import yaml
wf = yaml.safe_load(open('.github/workflows/deploy-extension.yml'))
steps = wf['jobs']['build']['steps']
names = [s.get('name') or s.get('uses') or s.get('run', '')[:30] for s in steps]
print(names)
assert 'checkout' in names[0], names[0]
assert names[1] == 'Check tag matches extension version', names[1]
print('OK: check runs second')
EOF
```

Expected output: the step list followed by `OK: check runs second`.

- [ ] **Step 3: Commit**

```bash
git add .github/workflows/deploy-extension.yml
git commit -m "ci: fail fast on tag/version mismatch in extension deploy"
```

---

### Task 2: Create release-extension.yml

**Files:**

- Create: `.github/workflows/release-extension.yml`

**Interfaces:**

- Consumes: `deploy-extension.yml` (dispatched by filename via `gh workflow run`; its `workflow_dispatch` trigger already exists).
- Produces: a `workflow_dispatch` workflow named `Release Extension` with inputs `bump` (choice: patch/minor/major, default patch) and `version` (optional string override). Task 3 verifies it.

- [ ] **Step 1: Write the workflow file**

Create `.github/workflows/release-extension.yml` with exactly:

```yaml
name: Release Extension

on:
  workflow_dispatch:
    inputs:
      bump:
        description: 'Version bump type'
        type: choice
        options:
          - patch
          - minor
          - major
        default: patch
      version:
        description: 'Explicit version (overrides bump; use to resync after a store-side rollback)'
        type: string
        required: false

concurrency:
  group: deploy-extension
  cancel-in-progress: false

permissions:
  contents: write
  actions: write

jobs:
  release:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v6
        with:
          ref: main

      - uses: actions/setup-node@v6
        with:
          node-version: '22.22.2'
          cache: npm

      - name: Bump version
        id: bump
        working-directory: apps/extension
        env:
          VERSION_INPUT: ${{ inputs.version }}
          BUMP_INPUT: ${{ inputs.bump }}
        run: |
          npm version "${VERSION_INPUT:-$BUMP_INPUT}" --no-git-tag-version
          echo "version=$(node -p "require('./package.json').version")" >> "$GITHUB_OUTPUT"

      - name: Sync lockfile
        run: npm install --package-lock-only

      - name: Commit, tag, and push
        env:
          VERSION: ${{ steps.bump.outputs.version }}
        run: |
          git config user.name "github-actions[bot]"
          git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
          git commit -am "release: extension v${VERSION}"
          git tag "extension-v${VERSION}"
          git push origin main "extension-v${VERSION}"

      - name: Dispatch deploy workflow
        env:
          GH_TOKEN: ${{ github.token }}
          VERSION: ${{ steps.bump.outputs.version }}
        run: gh workflow run deploy-extension.yml --ref "extension-v${VERSION}"
```

Notes locked into this design (do not "improve" them away):

- Inputs are passed to the shell via `env:`, never interpolated directly into `run:` scripts (script-injection hygiene). `npm version` also rejects any non-semver `version` input, failing the run before anything is pushed.
- `Sync lockfile` is required because the root `package-lock.json` records `packages["apps/extension"].version`; without it the deploy job's `npm ci` fails on lockfile drift.
- The concurrency group is deliberately the same as `deploy-extension.yml` (`deploy-extension`) so a release and a manual deploy cannot interleave.
- `actions/checkout` persists the `GITHUB_TOKEN` in git credentials by default, which is what lets the plain `git push` work with `contents: write`.
- The explicit `gh workflow run` dispatch exists because a `GITHUB_TOKEN` tag push will not fire the `extension-v*` tag trigger.

- [ ] **Step 2: Validate the YAML**

Run:

```bash
python3 - <<'EOF'
import yaml
wf = yaml.safe_load(open('.github/workflows/release-extension.yml'))
inputs = wf[True]['workflow_dispatch']['inputs']  # PyYAML parses bare `on:` as True
assert inputs['bump']['default'] == 'patch'
assert inputs['bump']['options'] == ['patch', 'minor', 'major']
assert inputs['version']['required'] is False
assert wf['permissions'] == {'contents': 'write', 'actions': 'write'}
assert wf['concurrency']['group'] == 'deploy-extension'
print('OK: release workflow valid')
EOF
```

Expected output: `OK: release workflow valid`.

- [ ] **Step 3: Commit**

```bash
git add .github/workflows/release-extension.yml
git commit -m "ci: add one-click extension release workflow"
```

---

### Task 3: Push and verify end to end

**Files:**

- None created or modified; this task verifies Tasks 1–2 on GitHub.

**Interfaces:**

- Consumes: both workflow files from Tasks 1–2, pushed to `main`.
- Produces: verified working release pipeline.

- [ ] **Step 1: Push main**

```bash
git push origin main
```

- [ ] **Step 2: Dry-run the deploy workflow (no store submission)**

Verifies the reordered check didn't break the deploy path and store credentials still validate:

```bash
gh workflow run deploy-extension.yml --ref main -f dry-run=true
sleep 10
gh run list --workflow=deploy-extension.yml --limit 1
gh run watch $(gh run list --workflow=deploy-extension.yml --limit 1 --json databaseId --jq '.[0].databaseId') --exit-status
```

Expected: run completes with conclusion `success`. (On `main` the ref is a branch, so the tag check is skipped — correct behavior; the tag-check path itself is exercised in Step 3.)

- [ ] **Step 3: Real release — REQUIRES USER CONFIRMATION**

This publishes to the Chrome Web Store and Firefox Add-ons for real. **Stop and confirm with the user before running.** When confirmed:

```bash
gh workflow run release-extension.yml -f bump=patch
sleep 10
gh run watch $(gh run list --workflow=release-extension.yml --limit 1 --json databaseId --jq '.[0].databaseId') --exit-status
```

Expected: release run succeeds (bump to `1.0.4`, commit + tag `extension-v1.0.4` pushed). Then watch the chained deploy:

```bash
gh run watch $(gh run list --workflow=deploy-extension.yml --limit 1 --json databaseId --jq '.[0].databaseId') --exit-status
```

Expected: deploy run on ref `extension-v1.0.4` succeeds — tag check passes within the first seconds, both store submissions succeed.

- [ ] **Step 4: Pull the release commit locally**

```bash
git pull origin main --tags
```

Expected: local `main` now has the `release: extension v1.0.4` commit and the `extension-v1.0.4` tag.
