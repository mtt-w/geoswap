# Contributing to GeoSwap

Thanks for your interest in contributing to GeoSwap. Everything in GeoSwap — the web app, the browser extension, and the `geoswap` npm package — is open source under the [MIT License](../LICENSE), with no accounts, tracking, or paid tiers.

## Workspace overview

- `packages/core/` — the `geoswap` npm package (coordinate parsing/conversion, projections, offline country lookup, bulk conversion, and reverse geocoding adapters)
- `packages/ui/` — shared Chakra UI v3 components, converter workspace, maps, settings, and release notes
- `apps/extension/` — WXT browser extension (Chrome and Firefox)
- `apps/web/` — React Router web app deployed on Cloudflare Workers

More detail:

- [Architecture](dev/architecture.md): how the apps and packages fit together
- [Dev workflow](dev/dev-workflow.md): scripts, Windows setup, extension debugging, troubleshooting
- [Releasing](dev/releasing.md): npm, web and extension releases, for maintainers
- [Format taxonomy](format-taxonomy.md): how each coordinate format is defined
- [Glossary](glossary.md): the terms used in the code and docs
- [Store images](../apps/extension/store/README.md): making the extension's store screenshots

## Getting started

Prerequisites: [mise](https://mise.jdx.dev/) (pins Node 22) or Node.js 22.

```bash
git clone https://github.com/mtt-w/geoswap.git
cd geoswap
./script/setup
./script/server web        # or: ./script/server extension
```

No database, API keys, or external accounts are required to run or test the project locally.

## Making changes

- Keep pull requests focused and minimal.
- Add or update focused Vitest tests alongside feature or bug-fix changes.
- Preserve privacy and client-side execution: do not add analytics, tracking, or unnecessary browser extension permissions (see [Extension permissions](dev/architecture.md#extension-permissions)).
- Treat user coordinate inputs and uploaded files as untrusted; return structured errors instead of throwing unhandled exceptions.

## Before opening a pull request

Run the full local check suite (mirrors CI):

```bash
./script/test
```

This runs typechecking, Vitest tests across all workspaces, ESLint, and Prettier formatting checks. You can also run `npm run build:package`, `npm run build:web`, and `npm run build:extension` to verify production builds.

## Reporting bugs and proposing features

- Open an issue on [GitHub Issues](https://github.com/mtt-w/geoswap/issues) with reproduction steps or sample coordinate inputs.
- For security vulnerabilities, please follow [SECURITY.md](SECURITY.md) instead of opening a public issue.
