# Plan: LAB-56 — Ruleset for `main`

## Goal

Changes reach `main` only through a pull request with passing CI checks.

## Affected files

- `.github/rulesets/main-protection.json` · create · ruleset definition
- `docs/plans/LAB-56-ruleset.md` · create · this plan

## Rules

Applies to the default branch, enforcement active, no bypass actors:

- no branch deletion, no non-fast-forward pushes;
- pull request required, merge, squash or rebase;
- required checks from GitHub Actions (app id 15368): `lint`, `typecheck`, `test`, `build`,
  `gitleaks`, `semgrep`, `dependency-review`.

## Decision: no required reviewer

This is a one-person lab, so no approval or code owner review is required. The decision is
recorded in the lab plan.

## Activation

Committing or merging the file changes nothing by itself. It takes effect only after it is
imported in Settings → Rules → Rulesets.

## Out of scope

- Importing the ruleset.
- Committing, pushing, `/release-check`.
