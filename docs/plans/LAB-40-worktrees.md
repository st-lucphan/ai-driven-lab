# Plan: LAB-40 — Git worktrees on macOS host and in Dev Containers

Status: Superseded by LAB-43 (docs/plans/LAB-43-worktrees-claude-way.md) — scripts/wt-*.sh were removed.

## Context

One task = one worktree = one branch = one session. Worktrees must work on the host and in Dev Containers, so `~/lab` is mounted at the same absolute path in the container (git worktree paths then match). Each worktree gets its own dev port.

## Goal

`scripts/wt-new.sh <branch>` creates an isolated sibling worktree with its own port; `wt-rm.sh` / `wt-clean-merged.sh` clean up.

## Affected files

- `.devcontainer/devcontainer.json` · modify · add `workspaceMount`, `workspaceFolder`, `.claude` volume, extend chown list
- `package.json` · modify · `"dev": "next dev -p ${PORT:-3000}"`
- `.env.example` · **no change** — already contains `PORT=3000`
- `scripts/wt-new.sh` · create · validate, create worktree, write `.env.local`, install, report
- `scripts/wt-rm.sh` · create · remove worktree + branch + prune
- `scripts/wt-clean-merged.sh` · create · call wt-rm for merged feat|fix|chore branches
- `CLAUDE.md` · modify · replace Workflow line "1 task = 1 session; `/clear` between tasks."
- `docs/plans/LAB-40-worktrees.md` · create · copy of this approved plan (required by CLAUDE.md; outside your "don't touch other files" list, so confirm)

## Implementation steps

1. `git switch -c chore/LAB-40-worktrees` from main (clean tree).
2. devcontainer.json: add `"workspaceMount": "source=${localWorkspaceFolder}/..,target=${localWorkspaceFolder}/..,type=bind"` and `"workspaceFolder": "${localWorkspaceFolder}"`; add mount `source=ai-driven-lab-claude-home,target=/home/node/.claude,type=volume`; prepend `/home/node/.claude` to the `sudo chown node ...` list. Everything else unchanged.
3. package.json dev script; `PORT=3000` already in `.env.example`.
4. `wt-new.sh` (`set -euo pipefail`, bash):
   - regex `^(feat|fix|chore)/[A-Z]+-[0-9]+-[a-z0-9-]+$`, else usage + exit 1
   - repo name = basename of main worktree root; path = `../<repo>--${branch//\//_}`; `git worktree add -b <branch> <path> main`
   - port = `3001 + (cksum(branch) % 99)` → 3001–3099; write `<path>/.env.local` with `PORT=<port>`
   - skip install if `REMOTE_CONTAINERS=true` or `/.dockerenv` exists; else `pnpm install --frozen-lockfile --prefer-offline` inside the worktree
   - print path, port, elapsed seconds (`SECONDS`)
5. `wt-rm.sh`: validate arg, resolve path the same way, `git worktree remove --force`, `git branch -D`, `git worktree prune`.
6. `wt-clean-merged.sh`: `git branch --merged main --list 'feat/*' 'fix/*' 'chore/*'` → loop `wt-rm.sh`; skip current branch.
7. CLAUDE.md Workflow line replaced with: "1 task = 1 worktree = 1 branch = 1 session; start a task with scripts/wt-new.sh; open each worktree in its own Dev Container."
8. `chmod +x scripts/*.sh`. No commit, no push.

## Acceptance criteria

- [ ] `scripts/wt-new.sh bad-name` exits non-zero with usage
- [ ] `scripts/wt-new.sh feat/LAB-99-test-worktree` creates `../ai-driven-lab--feat_LAB-99-test-worktree` with `.env.local` PORT in 3001–3099 and prints path, port, seconds
- [ ] `git worktree list` shows the new worktree, then not after `wt-rm.sh`; branch deleted
- [ ] JSON in devcontainer.json still parses; `pnpm lint && pnpm exec tsc --noEmit && pnpm test` pass

## Test strategy

| Criterion      | Proof                                                                                        |
| -------------- | -------------------------------------------------------------------------------------------- |
| validation     | manual run with invalid branch, check exit code                                              |
| create/remove  | run on host per task step 5, show `git worktree list` before/after                           |
| JSON valid     | `node -e "JSON.parse(require('fs').readFileSync('.devcontainer/devcontainer.json','utf8'))"` |
| no regressions | lint + tsc + test                                                                            |

## Out of scope

- Rebuilding/launching the Dev Container; committing or pushing; any other files.
