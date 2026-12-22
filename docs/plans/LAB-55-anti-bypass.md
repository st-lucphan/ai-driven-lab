# Plan: LAB-55 — Stop agents from switching checks off

Status: Approved (by Luc Phan, 2026-12-22)

Change at approval: `/next.config.ts`, `/vitest.setup.ts` and `/.gitignore` are also added to CODEOWNERS. Each can switch a check off: Next build flags, test setup, and Prettier ignoring files listed in `.gitignore`.

## Context

An agent can currently silence a failing check with an inline `eslint-disable` or `@ts-*` comment, or by editing a check's config. This change makes the comments ineffective and marks the config files as owned by `@st-lucphan`.

Branch `chore/LAB-55-anti-bypass` (from `main`).

## Goal

Inline comments can no longer turn off lint or type checks, and check config files have a declared code owner.

## Affected files

- `eslint.config.mjs` · modify · disable inline config, ban `@ts-*` comments
- `.github/CODEOWNERS` · create · declare owner of the check configs
- `docs/plans/LAB-55-anti-bypass.md` · create · this approved plan

## Component tree / data flow

`eslint.config.mjs` → `pnpm lint` (`--max-warnings 0`), used by `pnpm check`; the Lefthook pre-commit job runs ESLint with the same flag.

## Implementation steps

1. Save this plan.
2. Run the probes below before the change to confirm they are currently not caught.
3. In `eslint.config.mjs`, append after `eslintConfigPrettier`:

   ```js
   { linterOptions: { noInlineConfig: true } },
   {
     files: ["**/*.{ts,tsx,mts,cts}"],
     rules: {
       "@typescript-eslint/ban-ts-comment": [
         "error",
         { "ts-expect-error": true, "ts-ignore": true, "ts-nocheck": true },
       ],
     },
   },
   ```

   The plugin is already registered by `next/typescript` (8.75.0, checked with `eslint --print-config`).

4. Create `.github/CODEOWNERS`: header comment (one-person lab, the ruleset does not require code owner review, decision in the lab plan), then one `<path> @st-lucphan` line for each of:
   `/eslint.config.mjs` `/tsconfig.json` `/.prettierrc.json` `/.prettierignore` `/vitest.config.*` `/package.json` `/pnpm-workspace.yaml` `/.nvmrc` `/.gitleaks.toml` `/.gitleaksignore` `/.semgrepignore` `/.claude/` `/lefthook.yml` `/.github/` `/.devcontainer/` `/.mcp.json` `/CLAUDE.md` `/next.config.ts` `/vitest.setup.ts` `/.gitignore`
5. Run `pnpm check`.
6. Stop. No commit, no push, no `/release-check`.

## Acceptance criteria

- [ ] A `.ts` file with `// @ts-ignore`, `// @ts-expect-error` or `// @ts-nocheck` fails ESLint with `@typescript-eslint/ban-ts-comment`
- [ ] `// eslint-disable-next-line no-console` above a `console.log` does not suppress the `no-console` error
- [ ] `.github/CODEOWNERS` lists the 20 paths above, each owned by `@st-lucphan`
- [ ] `pnpm check` passes

## Test strategy

No test files are added. The probes pipe source into `pnpm exec eslint --max-warnings 0 --stdin --stdin-filename src/lib/probe.ts`, so nothing is written to the repo.

| Acceptance criterion      | Test that proves it                                 |
| ------------------------- | --------------------------------------------------- |
| `@ts-*` comments rejected | stdin probe, one per directive                      |
| `eslint-disable` ignored  | stdin probe with disable comment plus `console.log` |
| CODEOWNERS entries        | read the file and compare with the list             |
| Nothing else broken       | `pnpm check`                                        |

## Out of scope

- Ruleset or branch protection changes.
- Committing, pushing, `/release-check`.
