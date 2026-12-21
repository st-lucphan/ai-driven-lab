---
paths: ["src/components/**", "src/app/**/*.tsx"]
---

- One component per folder: `src/components/TaskItem/TaskItem.tsx` + `TaskItem.test.tsx`.
- Props typed with an exported `type <Name>Props`. No default exports for components.
- Accessible: buttons for actions, labelled inputs, one `<h1>` per page.
- Every component has a test: renders, main interaction, empty/error state.
