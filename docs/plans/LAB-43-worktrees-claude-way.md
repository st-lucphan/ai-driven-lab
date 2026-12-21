# Plan: LAB-43 — Worktrees the Claude Code way (one Dev Container, `claude --worktree`)

Status: Approved (by Luc Phan, 2026-12-21)

## Goal

Parallel tasks run as `claude --worktree <name>` sessions inside ONE Dev Container, with worktrees in
`.claude/worktrees/` as the Claude Code docs describe, replacing the sibling-folder + per-worktree-container setup.

## Background

The previous setup (sibling worktree folders in ~/lab, one Dev Container per worktree, one ~/.claude volume
shared by all containers) caused "Text file busy" when two containers installed Claude Code at the same time,
and would let two sessions write the same .claude.json concurrently. The Claude Code docs place worktrees in
`.claude/worktrees/` and keep Claude config in a per-project volume with `CLAUDE_CONFIG_DIR`.

References:

- https://code.claude.com/docs/en/worktrees
- https://code.claude.com/docs/en/devcontainer

## Affected files

- `.devcontainer/devcontainer.json` · modify · mount only the repo (same path), per-container Claude config volume,
  volume for `.claude/worktrees`
- `.gitignore` · modify · ignore `.claude/worktrees/`
- `.worktreeinclude` · create · copy `.env.local` into new worktrees
- `scripts/wt-new.sh`, `scripts/wt-rm.sh`, `scripts/wt-clean-merged.sh` · delete · replaced by `claude --worktree`
- `CLAUDE.md` · modify · new worktree workflow rules
- `docs/plans/LAB-43-worktrees-claude-way.md` · create · this plan
- `docs/plans/LAB-40-worktrees.md` · modify · mark as superseded

## Design

- `devcontainer.json`
  - `"workspaceMount": "source=${localWorkspaceFolder},target=${localWorkspaceFolder},type=bind"`
    `"workspaceFolder": "${localWorkspaceFolder}"`
    (only the repo, at the same absolute path; the container no longer sees the rest of ~/lab)
  - mounts:
    - keep `ai-driven-lab-node-modules-${devcontainerId}`, `ai-driven-lab-next-${devcontainerId}`,
      `ai-driven-lab-pnpm-store`
    - replace `ai-driven-lab-claude-home` with
      `"source=claude-code-config-${devcontainerId},target=/home/node/.claude,type=volume"` (as in the docs)
    - add `"source=ai-driven-lab-worktrees-${devcontainerId},target=${containerWorkspaceFolder}/.claude/worktrees,type=volume"`
      (Linux volume: fast pnpm install per worktree, no copyfile errors on the macOS bind mount)
  - keep `remoteEnv`: `PATH` and `"CLAUDE_CONFIG_DIR": "/home/node/.claude"`
  - `postCreateCommand`: chown list becomes
    `node_modules .next .claude/worktrees /home/node/.pnpm-store /home/node/.claude`
    (rest of the command unchanged)
- `.gitignore`: add `.claude/worktrees/`
- `.worktreeinclude`: one line `.env.local`
- `CLAUDE.md`, Workflow section — replace the old worktree line (wt-new.sh / one Dev Container per worktree) with:
  - Parallel tasks: run `claude --worktree <TICKET>-<slug>` inside the Dev Container
    (1 task = 1 worktree = 1 branch = 1 session).
  - First thing in a new worktree: rename the branch to `feat|fix|chore/<TICKET>-<slug>` with `git branch -m`,
    then run `pnpm install --frozen-lockfile --prefer-offline`.
  - Run the dev server with a unique port per worktree, e.g. `PORT=3001 pnpm dev`.
  - Worktrees live only inside the container; never run `git worktree prune` on the host.

## Implementation steps

1. (Manual, done before this task) Remove the old sibling worktrees and any unused task branches.
2. Update `devcontainer.json`, `.gitignore`, `.worktreeinclude`, `CLAUDE.md`; delete `scripts/wt-*.sh`.
3. (Manual) Review, merge, Rebuild and Reopen in Container, log in to Claude once.
4. (Manual) Verify AC1–AC7.

## Acceptance criteria

- [ ] AC1: In the container, `ls ..` does not show other ~/lab folders (only the repo is mounted)
- [ ] AC2: `claude -w LAB-98-check` creates `.claude/worktrees/LAB-98-check`; `git status` works there
- [ ] AC3: In that worktree, after `git branch -m feat/LAB-98-check` and
      `pnpm install --frozen-lockfile --prefer-offline`, `pnpm test` passes; worktree + install < 30 s
- [ ] AC4: A second terminal runs `claude -w LAB-97-check` at the same time; both sessions work, no login prompt
- [ ] AC5: `PORT=3001 pnpm dev` (LAB-98) and `PORT=3002 pnpm dev` (LAB-97) run together;
      a task created on one port is not visible on the other
- [ ] AC6: Exiting the sessions removes the clean worktrees; `git worktree list` in the container shows only main
- [ ] AC7: `git status` in the main checkout never shows `.claude/worktrees/`

## Test strategy

Manual checks AC1–AC7, with a screenshot for each.

## Risks and mitigations

- Worktrees are not visible on the Mac → push branches to keep work safe.
- `git worktree prune` on the Mac would drop the container's worktree metadata → never run it on the host.
- New Claude config volume → log in once after the rebuild.
- `claude --worktree` names branches `worktree-<name>` → rename to `feat|fix|chore/...` right away (CLAUDE.md rule).
- Git also keeps its own metadata in `.git/worktrees/<name>`; that is normal and managed by git.

## Rollback

Revert the PR and Rebuild Container.

## Out of scope

CI changes, auth tokens, feature tasks.
