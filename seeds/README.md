# Seeds

Seed data files (CSV/JSON) for local development live in this directory.

Convention (borrowed from hermes-billing-poc):

- **Data files** go here at the repo root — one file per dataset, named after
  the table or domain it populates (e.g. `contracts.csv`, `plans.json`).
- **Seed runner scripts** live in `packages/db/scripts/` and read from this
  directory. They get wired into `script/setup` so a fresh clone ends up with
  a usable local database.

There is no seed data yet — this directory establishes the location and
convention ahead of the auth/billing tables (see `apps/web/.env.example`
phases). When the first tables land, add the data file here, the runner in
`packages/db/scripts/`, and the call in `script/setup`.
