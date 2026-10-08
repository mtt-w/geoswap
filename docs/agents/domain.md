# Domain Docs

GeoSwap uses a single-context domain documentation layout shared by its
extension, web app, and packages.

## Before exploring, read these

Read `docs/architecture.md` first, as required by `AGENTS.md`, then:

- Root `GLOSSARY.md`, for domain terminology.
- Relevant decisions in `docs/adr/`.

If a root `GLOSSARY-MAP.md` is introduced later, follow its links to the
glossaries relevant to the task and read the corresponding context ADRs.

If domain documents do not exist, proceed silently. Do not flag their
absence or suggest creating them upfront. The `domain-modeling` skill
creates them lazily when terms or decisions are resolved.

## File structure

- `GLOSSARY.md`: shared domain vocabulary.
- `docs/adr/NNNN-<decision>.md`: numbered architecture decisions.

## Use the glossary's vocabulary

Use defined domain terms in issue titles, proposals, hypotheses, and test
names. Avoid synonyms the glossary explicitly excludes. If a needed
concept is missing, reconsider the term or note the gap for
`domain-modeling`.

## Flag ADR conflicts

Explicitly identify any proposal that contradicts an existing ADR,
including the ADR reference and why the decision should be revisited.
