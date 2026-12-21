# Plan: LAB-52 — Layer 1 agent hooks

Status: Approved (by Luc Phan, 2026-12-21)

## Goal

PreToolUse hooks plus a stricter `.claude/settings.json` block destructive git/rm commands, hook skipping, git config tampering and secret env file access.

## Affected files

- `docs/plans/LAB-52-agent-hooks.md` · create · this plan, saved after approval
- `.claude/hooks/test-guards.sh` · create · table-driven tests: builds PreToolUse JSON with `jq -n`, pipes it to a guard, expects exit 2 or 0, prints PASS/FAIL counts, exits 1 on any failure
- `.claude/hooks/env-names.sh` · create · sourced helper `is_secret_env_name <basename>`: lowercased `.env` / `.env.*` is secret unless `.env.example|.sample|.template`; glob names (`.en?.local`, `.env*`) count as secret when they could match a secret name
- `.claude/hooks/guard-files.sh` · create · Read|Grep: checks `tool_input.file_path`, `.path`, `.glob` basenames
- `.claude/hooks/guard-bash.sh` · create · Bash: checks `tool_input.command`
- `.claude/settings.json` · modify · keep every current allow/deny; add the new deny/ask rules, `disableAllHooks: false`, `permissions.disableBypassPermissionsMode: "disable"`, two PreToolUse hooks

## Data flow

Claude tool call → PreToolUse hook gets JSON on stdin → guard parses it with jq (no jq → stderr "install jq", exit 2) → exit 2 with a reason on stderr blocks, exit 0 allows.

## Implementation steps

1. `git checkout -b chore/LAB-52-agent-hooks` from main; save this plan to docs/plans.
2. Write `test-guards.sh` with every block/allow case from the ticket; run it and confirm it fails.
3. `env-names.sh`, then `guard-files.sh`.
4. `guard-bash.sh`: strip heredoc bodies and quoted commit messages first (so a `-m` text that mentions "rm -rf" is allowed); split on `; && || | ( )`, newlines, `do/then`; per segment drop `VAR=x` prefixes, `sudo`/`env`/`xargs`/`command`/`exec`/`nohup`/`time`, leading `\`, path prefixes (`/bin/rm` → `rm`); for git, drop `-C <dir>` / `-c k=v` (but flag `-c core.hooksPath`) and match the subcommand rules; also whole-command scans for `.git/config|hooks|info|worktrees`, `LEFTHOOK=0|false` and secret env tokens (incl. `--env-file=`).
5. `chmod +x` all four scripts; iterate until every test passes.
6. Merge settings.json with jq (existing rules first, then the new ones, no duplicates); check it with `jq empty`.
7. Run `bash .claude/hooks/test-guards.sh`, show the summary, then `pnpm check`.

## Acceptance criteria

- [ ] Every block case in the ticket exits 2 and every allow case exits 0 (git status, push origin feat/x, branch -d, rm one-file.ts, cat .env.example, heredoc mentioning rm -rf, git restore --staged, git config --get).
- [ ] No jq on PATH → both guards exit 2 with an install message (tested with a PATH that has no jq).
- [ ] settings.json still has all 16 allow and 11 deny rules, plus the new ones; `pnpm check` passes.

## Test strategy

- All criteria → `.claude/hooks/test-guards.sh` (one line per case, summary at the end).

## Out of scope / notes

- No commit, push or /release-check (you verify first).
- Once settings.json has the hooks, they also guard my own commands; I will avoid naming secret env files in commands.
- Regex guards are best effort (no full shell parse); permission deny rules stay the second layer.

## Scope change (approved)

Approved by Luc Phan on 2026-12-21, after implementation.

Extra blocks in `guard-bash.sh` (beyond the ticket):

- `git -c core.fsmonitor=…` (and any mention of `core.fsmonitor`): fsmonitor runs an arbitrary command on git calls.
- `HUSKY=0` / `HUSKY=false`: same as `LEFTHOOK=0`, skips hooks.
- `git push --mirror`: overwrites and deletes remote refs like a force push.
- `git branch -f` / `--force` / `-M`: forcibly moves or overwrites an existing branch.
- Redirects over a `.git` file (`> .git`, `> worktree/.git`) and any `gitdir:` text: rewrites a worktree link.

Changed allow case:

- `.env.sample.bak` is now treated as secret: it matches `.env.*` and is not one of the three exact exceptions (`.env.example`, `.env.sample`, `.env.template`). The allow case became `cp .env.example .env.sample`.

Heredoc hang fix:

- `git commit -m "$(cat <<'EOF' … EOF)"` made `guard-bash.sh` loop forever: the recursive check of `$( … )` overwrote `BASH_REMATCH`, so the substitution was never removed. The match is now saved before recursing.

Tests (`.claude/hooks/test-guards.sh`, "scope change (approved)" sections):

- One or more block cases per extra rule, plus allow cases `git branch -m` and a normal push.
- Block cases for `.env.sample.bak` (Bash and Read).
- Heredoc regression cases (plain and nested `$( )`), and each guard call now runs under `timeout 10` when available, so a hang fails the case instead of stalling the run.

Bash writes to protected config (approved by Luc Phan on 2026-12-21, after review):

- Gap: in auto mode, `printf '\n' >> .claude/settings.json` changed the file with no prompt, skipping the `Edit(.claude/settings.json)` ask rule.
- Fix: `guard-bash.sh` blocks Bash writes to `.claude/settings.json`, `.claude/settings.local.json`, `.claude/hooks/**`, `.mcp.json`, `lefthook.yml`, `lefthook-local.*` and `.github/**` through redirects (`>`, `>>`, `&>`, `2>`, `>|`, `<>`), `tee`, `cp`, `mv`, `install`, `ln`, `dd of=`, `sed -i`/`--in-place`, `perl -i`, `truncate` and `chmod`/`chown`/`chgrp`. The message says: "Edit this file with the Edit tool so the user is asked."
- Reads stay allowed (`cat`, `grep`, `jq . file`, `sed -n`, `cp <protected> /tmp/x`, `< file`). Quoted text that only mentions a redirect (`echo "… >> .claude/settings.json"`, commit messages) stays allowed.
- Path matching ignores case and handles `./`, `//`, `..`, `$CLAUDE_PROJECT_DIR/…` and simple globs (`.claude/sett*`, `cp x/* .claude/`).
- Also blocked: `mv` of a protected file or of the project's `.claude` folder away, `cp -r …/.claude .`, `chmod`/`chown` on `.claude`, and `ln` that links to a protected file (a later write through the link would skip the prompt).
- Side effect: `chmod +x` on `.claude/hooks/*` from Bash is now blocked; the user runs it.
- Not covered (best effort): paths in variables, relative paths after `cd`, and other programs that write files (`python -c`, `node -e`, `rm`, `touch`, `git checkout -- <file>`). The ask rules and review stay the other layer.
- Extra affected file: `docs/LESSONS.md` (one row).
- Tests: `.claude/hooks/test-guards.sh` section "Bash writes to protected config": block cases for every form and path variant, allow cases for reads and for writes to unprotected paths (`.claude/notes.md`, `settings.json` at the root, `.github-notes.txt`, `cp -r .claude /tmp/claude-backup`).
