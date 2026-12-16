---
name: release-check
description: Pre-PR checklist. Use before opening a pull request.
---
1. `git status`: no stray files, no `.env*` or `.data/`.
2. Run `pnpm lint && pnpm test && pnpm build`. All must pass.
3. Branch name matches `feat|fix|chore/<TICKET>-<slug>`.
4. Commit with a Conventional Commits message and push the branch.
5. Draft the PR:
   - Title: Conventional Commits, same as the commit subject, in its own code block.
   - Description: raw Markdown inside one ```markdown code block (not rendered), ready to paste into GitHub.
     Follow the sections of `.github/pull_request_template.md`: What & why · Plan · How tested.
