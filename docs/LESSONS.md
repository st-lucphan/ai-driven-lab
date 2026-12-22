# Lessons

| Date       | Mistake or problem                                                                      | Fix added (rule / skill / lint / config)                                    |
| ---------- | --------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| 2026-12-15 | Starter lockfile pinned a package newer than the 21-day pnpm policy                     | rollup override + repo-level `minimumReleaseAge`                            |
| 2026-12-15 | Node 18 has no global `crypto`                                                          | Import from `"crypto"`; Node 18 noted in CLAUDE.md                          |
| 2026-12-15 | Running `pnpm build` while `pnpm dev` runs breaks dev CSS                               | Stop dev before build                                                       |
| 2026-12-15 | VS Code used its bundled TypeScript and showed false CSS import errors                  | Workspace TS in `.vscode/settings.json`                                     |
| 2026-12-15 | pnpm store and node_modules in the shared macOS folder were slow and failed (copyfile)  | Docker volumes, `.pnpm-store` in `.gitignore`                               |
| 2026-12-15 | `corepack enable` failed with EACCES in the container                                   | Dropped corepack; image pnpm follows `packageManager`                       |
| 2026-12-15 | New Claude Code needs Node 22+                                                          | Official `install.sh` in the Dev Container                                  |
| 2026-12-15 | Fixed volume names would be shared across clones/worktrees                              | `${devcontainerId}` in volume names                                         |
| 2026-12-15 | VS Code forwards git HTTPS credentials and the SSH agent into the container             | Accepted and documented; branch protection in L5                            |
| 2026-12-15 | Context7 MCP 4.x fails on Node 18 (`File is not defined`)                               | Context7 remote over HTTP                                                   |
| 2026-12-15 | `npx` ignores pnpm `minimumReleaseAge`                                                  | No npx; remote MCP or pinned `pnpm dlx`                                     |
| 2026-12-15 | zsh treats `#` literally, so `pnpm install # comment` tried to install "#"              | `setopt interactivecomments`                                                |
| 2026-12-21 | Bash redirect (>>) bypassed the Edit ask rule on .claude/settings.json                  | guard-bash blocks writes to protected config                                |
| 2026-12-22 | Lefthook 2.x skips pre-push jobs when there is nothing to push (no matching push files) | Test by hand with `lefthook run pre-push --force`; real pushes have commits |
