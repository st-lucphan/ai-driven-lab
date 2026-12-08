---
name: new-component
description: Create a new UI component with its test. Use when asked to add or extract a component.
---
1. Read `.claude/rules/components.md` and `.claude/rules/testing.md`.
2. Create `src/components/<Name>/<Name>.tsx` and `<Name>.test.tsx`.
3. Write the test first and run `pnpm test` to see it fail.
4. Implement the component until the test passes.
5. Run `pnpm lint && pnpm test`. Fix everything before reporting done.
