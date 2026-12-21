---
paths: ["src/**/*.test.ts", "src/**/*.test.tsx"]
---

- Test file sits next to the file it tests.
- Components: query by role or label (Testing Library), not by class or test id.
- Cover: renders, main interaction, empty or error state.
- Test names describe behaviour: "shows an error when the title is empty".
