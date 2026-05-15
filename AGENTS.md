# Codex instructions for this repo

## Read these first

This repo has additional instructions in:

- .github/copilot-instructions.md
- .github/instructions/chakra-ui-llms-full.md
- .github/instructions/coordinate_parser_spec.instructions.md
  (If they exist, read and follow them.)

## Must-follow rules (non-negotiable)

1. Follow existing patterns first:

   - Match the repo’s TypeScript/React conventions, file structure, and naming.
   - Don’t introduce new frameworks/libraries unless explicitly requested.

2. Keep diffs tight:

   - Make the smallest change that solves the problem.
   - No drive-by refactors, renames, reformatting, or dependency churn.

3. Don’t guess:

   - If a requirement is unclear, inspect relevant code and state assumptions. If a direction is not perfectly clear, defer to prompting.
   - Prefer reading existing utilities/types over inventing new ones.

4. Safety + privacy:

   - Never add or log secrets/tokens.
   - Don’t add tracking/analytics.
   - Treat user inputs as untrusted; validate/guard accordingly.

5. Maintain compatibility:

   - Don’t break exported APIs/extension behavior without calling it out explicitly.
   - Avoid breaking changes to storage formats, query params, or URL schemas unless requested.

6. Testing/validation is required:
   - Don’t claim “fixed” unless you ran the appropriate commands below (or explicitly say you could not).
   - Treat tests as first class citizens. Always add/create tests with feature development.

## Project commands (use these exactly)

- Install: `npm install`
- Dev (Brave): `npm run dev:extension`
- Dev (Firefox): `npm run dev:extension:firefox`
- Dev (Web): `npm run dev:web`
- Build: `npm run build:extension`
- Build (Firefox): `npm run build:extension:firefox`
- Build (Web): `npm run build:web`
- Typecheck: `npm run typecheck`
- Test: `npm test`
- Format check: `npm run format:check`
- Format (write): `npm run format`

### Codex sandbox Node/npm path

This repo pins Node via `mise.toml`. If the Codex sandbox shell does not have
`node` or `npm` on `PATH`, do not skip validation or claim the toolchain is
unavailable. Run the same project commands through `mise exec --`, for example:

- `mise exec -- npm test`
- `mise exec -- npm run typecheck`
- `mise exec -- npm run format:check`

## Expectations for changes

- TypeScript:
  - Prefer correct types over `any`. If you must use `any`, isolate it and explain why.
  - Avoid widening types unnecessarily; keep types narrow and composable.
- React:
  - Prefer simple components/hooks over abstractions.
  - Avoid unnecessary re-renders and avoid adding state when derived values work.
- UI:
  - Use Chakra UI (v3) patterns already in the repo.
- Code style:
  - Keep formatting stable; only run `npm run format` when needed for touched files.
