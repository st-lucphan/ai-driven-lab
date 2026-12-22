# Plan: LAB-53 — Layer 2 git hooks with Lefthook

Status: Approved (by Luc Phan, 2026-12-22)

## Goal

`git commit` runs prettier, eslint and gitleaks on staged files; `git push` runs typecheck and tests; `pnpm install` installs the hooks.

## Affected files

- `docs/plans/LAB-53-git-hooks.md` · create · this plan, saved after approval
- `package.json` · modify · `lefthook` devDependency (exact version, via `pnpm add -D`), script `"prepare": "lefthook install"`
- `pnpm-lock.yaml` · modify · by pnpm
- `pnpm-workspace.yaml` · modify · add `ignoredBuiltDependencies: [lefthook]` with a comment; keep `minimumReleaseAge: 30240` and `saveExact: true`
- `lefthook.yml` · create · the hook jobs

## Component tree / data flow

git commit → `.git/hooks/pre-commit` (written by `lefthook install`) → jobs run one after another (`piped: true`, stops at the first failure): prettier → eslint → gitleaks. Fixed files are re-staged (`stage_fixed`).
git push → `pre-push` → `pnpm typecheck` → `pnpm test`.

## Implementation steps

1. Create branch `chore/LAB-53-git-hooks` from main; save this plan.
2. `pnpm add -D lefthook` (respect `minimumReleaseAge`, no bypass).
3. Add `"prepare": "lefthook install"` to `package.json` scripts.
4. Edit `pnpm-workspace.yaml`: add `ignoredBuiltDependencies: [lefthook]` with a comment.
5. Create `lefthook.yml` (prettier, eslint, gitleaks; typecheck, test).
6. `pnpm install` so the `prepare` script installs the hooks; check with `pnpm exec lefthook validate`.
7. Dry-run: `pnpm exec lefthook run pre-commit --all-files` and `pnpm exec lefthook run pre-push`; check `git status` after.
8. `pnpm check`.

## Acceptance criteria

- [ ] `package.json` has `lefthook` pinned to an exact version in devDependencies and `"prepare": "lefthook install"`.
- [ ] `pnpm-workspace.yaml` keeps `minimumReleaseAge` and `saveExact` and has `ignoredBuiltDependencies: [lefthook]` with a comment.
- [ ] `pnpm exec lefthook validate` passes; `.git/hooks/pre-commit` and `.git/hooks/pre-push` exist and call lefthook.
- [ ] pre-commit job order is prettier, eslint, gitleaks; pre-push order is typecheck, test.
- [ ] With gitleaks missing from PATH, the gitleaks job fails with "install gitleaks".
- [ ] `pnpm check` passes. Nothing committed or pushed.

## Test strategy

| Acceptance criterion                                  | Test that proves it                                                                        |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Config valid, jobs ordered                            | `pnpm exec lefthook validate`, `pnpm exec lefthook dump`                                   |
| Hooks installed                                       | `ls .git/hooks/pre-commit .git/hooks/pre-push`                                             |
| Jobs pass on the repo                                 | `pnpm exec lefthook run pre-commit --all-files`, `pnpm exec lefthook run pre-push --force` |
| gitleaks missing message                              | run the gitleaks snippet with a `PATH` without gitleaks                                    |
| Whole repo healthy                                    | `pnpm check`                                                                               |
| commit with any/console.log is rejected by eslint     | commit a staged file containing `any` or `console.log`                                     |
| commit with a fake ghp_ token is rejected by gitleaks | commit a staged file containing a fake `ghp_` token                                        |

## Out of scope

- No commit, push or `/release-check`.
- No `commit-msg` hook, no CI changes, no `lefthook-local.yml`.
