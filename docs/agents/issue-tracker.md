# Issue tracker: GitHub

Issues and specs live in GitHub Issues for `designmatty/geoswap`.
Use the `gh` CLI from this clone, or pass `--repo designmatty/geoswap`
explicitly. Authenticate with `gh auth login` before tracker operations.

## Conventions

- Create: `gh issue create --title "..." --body-file <file>`.
- Read: `gh issue view <number> --json number,title,body,labels,comments`.
- List: `gh issue list --state open --json number,title,body,labels,comments`.
  Add label filters as needed.
- Comment: `gh issue comment <number> --body-file <file>`.
- Apply or remove labels: `gh issue edit <number> --add-label "..."`
  or `--remove-label "..."`.
- Close: `gh issue close <number> --comment "..."`.
- Link a child: `gh issue create --parent <parent> ...`, or
  `gh issue edit <parent> --add-sub-issue <child>`.
  Where sub-issues are unavailable, use a task list in the parent and
  `Part of #<parent>` at the top of the child body.

For multiline bodies, write the exact text to a temporary file and use
`--body-file`.

## Pull requests as a triage surface

**PRs as a request surface: no.**

GitHub shares issue and PR numbers. When a reference is ambiguous, try
`gh pr view <number>` and fall back to `gh issue view <number>`.

## Skill operations

When a skill says "publish to the issue tracker", create a GitHub issue.
When it says "fetch the relevant ticket", read the referenced issue.

## Wayfinding operations

- Map: one issue labelled `wayfinder:map`, with Notes, Decisions-so-far,
  and Fog sections.
- Child tickets: link to the map as sub-issues and label
  `wayfinder:<type>` (`research`, `prototype`, `grilling`, or `task`).
- Blocking: use native GitHub issue dependencies where available.
  Otherwise, put `Blocked by: #<number>` at the top of the child body.
- Frontier: choose the first open, unassigned child in map order whose
  blockers are all closed.
- Claim: `gh issue edit <number> --add-assignee @me`.
- Resolve: comment with the answer, close the child, and add a brief
  result and link to the map's Decisions-so-far section.
