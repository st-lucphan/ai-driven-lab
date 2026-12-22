# Plan: LAB-54 — Layer 3 CI on GitHub Actions

Status: Approved (by Luc Phan, 2026-12-22)

Change at approval: no local `docker run semgrep` test, because the Dev Container has no Docker. The PR's CI run verifies semgrep. Do not install Docker or semgrep.

## Context

Layers 1 (agent hooks, LAB-52) and 2 (git hooks, LAB-53) run on the developer's machine and can be skipped. Layer 3 repeats the checks on GitHub, and adds build, SAST and dependency review. This task also closes the LAB-53 doc leftovers.

## Goal

Every pull request and every push to main runs lint, typecheck, test, build, gitleaks and semgrep on GitHub; pull requests also run dependency review.

## Affected files

- `docs/plans/LAB-54-ci.md` · create · this plan, saved after approval
- `.github/actions/setup/action.yml` · create · composite: pnpm, Node from `.nvmrc`, install
- `.github/workflows/ci.yml` · create · the seven jobs
- `docs/plans/LAB-53-git-hooks.md` · modify · LAB-53 leftovers
- `docs/LESSONS.md` · modify · one new row

## Component tree / data flow

pull_request / push to main → `ci.yml`

- lint, typecheck, test, build: checkout → `./.github/actions/setup` → pnpm script
- gitleaks: checkout (full history) → download + verify binary → scan
- semgrep: in `semgrep/semgrep` container, checkout → scan
- dependency-review (pull_request only): checkout → action

Pins (all releases at least 21 days old on 2026-12-22):

| What                               | Tag     | Published  | Pin                                                                       |
| ---------------------------------- | ------- | ---------- | ------------------------------------------------------------------------- |
| `pnpm/action-setup`                | v6.1.1  | 2026-11-03 | `73e46992e05b19abd31f2f3c20e0e7370d762115` (`^{}` line)                   |
| `actions/checkout`                 | v7.0.1  | 2026-07-20 | `3d3c42e5aac5ba805825da76410c181273ba90b1`                                |
| `actions/setup-node`               | v7.1.0  | 2026-10-08 | `949feb2413d6458794dcd2491c4babbbce0c15c1`                                |
| `actions/dependency-review-action` | v5.0.1  | 2026-11-17 | `bbc44d14a204704ccc493733616cd1e93a0321ec`                                |
| gitleaks linux_x64                 | 8.30.1  | 2026-03-21 | sha256 `551f6fc83ea457d62a0d98237cbad105af8d557003051f41f3e7ca7b3f2470eb` |
| `semgrep/semgrep` image            | 1.187.0 | 2026-11-24 | version tag                                                               |

`actions/setup-node` v7.2.0 (2026-12-02) is 20 days old, so it is not used.

## Implementation steps

1. `git switch -c chore/LAB-54-ci main`; save this plan to `docs/plans/LAB-54-ci.md`.
2. Create `.github/actions/setup/action.yml` with the Write tool (guard-bash protects `.github/**`, so you will be asked):
   - `pnpm/action-setup` with no `version` input, so it reads `packageManager`
   - `actions/setup-node` with `node-version-file: .nvmrc`, `cache: pnpm`
   - `run: pnpm install --frozen-lockfile` (`shell: bash`)
3. Create `.github/workflows/ci.yml`:
   - `on: pull_request` and `push: { branches: [main] }`; `permissions: { contents: read }`
   - `concurrency: { group: ci-${{ github.event.pull_request.number || github.ref }}, cancel-in-progress: true }`
   - jobs named exactly `lint`, `typecheck`, `test`, `build`, `gitleaks`, `semgrep`, `dependency-review`, all on `ubuntu-latest`
   - lint runs `pnpm format:check`, then `pnpm lint`
   - gitleaks: `fetch-depth: 0`; download into `$RUNNER_TEMP`, check the sha256; flags `--ignore-gitleaks-allow --redact --no-banner --verbose`; on pull_request add `--log-opts="origin/$BASE_REF..HEAD"`, with `BASE_REF` passed through `env` (no `${{ }}` inside the script)
   - semgrep: `container: { image: semgrep/semgrep:1.187.0 }`; the exact command from the ticket
   - dependency-review: `if: github.event_name == 'pull_request'`, `fail-on-severity: high`
   - every checkout uses `persist-credentials: false`
4. LAB-53 plan, test strategy: use `pnpm exec lefthook run pre-push --force`; add rows "commit with any/console.log is rejected by eslint" and "commit with a fake ghp_ token is rejected by gitleaks".
5. `docs/LESSONS.md`: add the row "Lefthook 2.x skips pre-push jobs when there is nothing to push (no matching push files)" → "Test by hand with `lefthook run pre-push --force`; real pushes have commits", dated 2026-12-22.
6. Verify (below). Leave everything uncommitted.

Two small additions beyond the ticket: the gitleaks checksum check and `persist-credentials: false`.

## Acceptance criteria

- [ ] Branch is `chore/LAB-54-ci`, created from main; nothing committed or pushed.
- [ ] `ci.yml` has the seven job names, triggers, `contents: read` and cancel-in-progress concurrency as above.
- [ ] Every `uses:` of a remote action is a 40-character SHA with a `# <tag>` comment.
- [ ] gitleaks scans `origin/<base>..HEAD` on pull_request and all history on push.
- [ ] dependency-review runs only on pull_request.
- [ ] LAB-53 plan and LESSONS.md hold the three new rows and the `--force` command.
- [ ] `pnpm check` passes.

## Test strategy

| Acceptance criterion                               | Test that proves it                                                                                           |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Valid YAML, repo format                            | `pnpm check` (includes `prettier --check .`)                                                                  |
| Pins are SHAs                                      | `grep -rn "uses:" .github`, compare with `git ls-remote`                                                      |
| Jobs pass on a clean checkout (no `next-env.d.ts`) | clone into the scratchpad, then `pnpm install --frozen-lockfile`, `pnpm typecheck`, `pnpm test`, `pnpm build` |
| gitleaks commands work                             | run both forms locally with gitleaks 8.30.1                                                                   |
| semgrep passes                                     | the `semgrep` job in the PR's CI run                                                                          |
| LAB-53 command                                     | `pnpm exec lefthook run pre-push --force`                                                                     |
| Workflow runs on GitHub                            | only after you push and open the PR (not done in this task)                                                   |

If the PR's semgrep job reports findings, or a clean checkout fails, I stop and ask: fixing them would touch files outside this list.

## Out of scope

- No commit, push, PR or `/release-check`.
- No branch protection or required checks (repo settings).
- No changes to source code, `package.json` or hooks.
