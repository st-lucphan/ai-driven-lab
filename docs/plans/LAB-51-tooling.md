# Plan: LAB-51 — Prettier + stricter lint + `pnpm check`

Status: Approved (by Luc Phan, 2026-12-21)

## Goal

One command (`pnpm check`) runs formatting, lint (warnings fail), typecheck and tests, and the "done" rule uses it.

## Affected files

- `package.json` · modify · add prettier + eslint-config-prettier (devDeps), new scripts, `lint` → `eslint . --max-warnings 0`
- `pnpm-lock.yaml` · modify · produced by `pnpm add -D` (minimumReleaseAge 30240 in pnpm-workspace.yaml stays as is)
- `.prettierrc.json` · create · `{}`
- `.prettierignore` · create · pnpm-lock.yaml, .next, node_modules, coverage, .claude/worktrees, .data
- `eslint.config.mjs` · modify · import `eslint-config-prettier/flat` and put it last in the array
- `CLAUDE.md` · modify · done rule → run `pnpm check` before saying a task is done
- `docs/plans/LAB-51-tooling.md` · create · this plan once approved
- Any tracked file Prettier rewrites (formatting only; .gitignore paths are skipped by Prettier anyway)
- Any source/test file that needs a real fix for lint/type/test errors; none expected since baseline is green. If one comes up I will list it before going on.
- `pnpm-workspace.yaml` · modify · add `saveExact: true` (scope change)
- `.claude/skills/release-check/SKILL.md` · modify · use `pnpm check && pnpm build` (scope change)
- `.claude/skills/new-component/SKILL.md` · modify · use `pnpm check` (scope change)

## Scope change (approved)

Approved by Luc Phan, 2026-12-21:

1. Pin `prettier` and `eslint-config-prettier` to the exact installed versions (3.10.1, 10.1.9) in `package.json`, add `saveExact: true` to `pnpm-workspace.yaml` (keep `minimumReleaseAge`), and run `pnpm install` so the lockfile stays consistent.
2. Update the `release-check` skill to run `pnpm check && pnpm build` and the `new-component` skill to run `pnpm check`, replacing the old separate commands.

## Implementation steps

1. Save the approved plan to `docs/plans/LAB-51-tooling.md`.
2. `pnpm add -D prettier eslint-config-prettier`; no version pins or overrides; if minimumReleaseAge blocks a version, report it instead of bypassing.
3. Check eslint-config-prettier docs (Context7) for the flat-config import, then add it last in `eslint.config.mjs`.
4. Create `.prettierrc.json` and `.prettierignore`; update scripts (format, format:check, typecheck, lint, check).
5. Run `pnpm format` once; count changed files with `git diff --stat` (separating them from my hand edits).
6. Run `pnpm check`; fix every failure for real (no eslint-disable, @ts-ignore, skipped tests, passWithNoTests).
7. Edit CLAUDE.md "done" rule; re-run `pnpm format:check` so CLAUDE.md itself stays formatted.

## Acceptance criteria

- [ ] `pnpm check` exits 0
- [ ] `pnpm format:check` reports all files formatted
- [ ] `pnpm lint` fails on any warning (--max-warnings 0)
- [ ] `grep -rn "eslint-disable\|@ts-ignore\|\.skip(\|passWithNoTests" src` finds nothing new
- [ ] No commit, no push, /release-check not run

## Out of scope

- `.claude/skills/release-check` and `new-component` still name the old commands; not changing them unless you want it
- CI workflow changes
