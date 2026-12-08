---
name: release-check
description: Pre-PR checklist. Use before opening a pull request.
---
1. `git status`: no stray files, no `.env*` or `.data/`.
2. Run `pnpm lint && pnpm test && pnpm build`. All must pass.
3. Branch name matches `feat|fix|chore/<TICKET>-<slug>`.
4. Commit with a Conventional Commits message and push the branch.
5. Draft a PR description: what changed, why, how it was tested.
