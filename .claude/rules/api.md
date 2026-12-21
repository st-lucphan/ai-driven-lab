---
paths: ["src/app/api/**"]
---

- Route handlers stay thin: parse → call `src/lib/<resource>.ts` → `NextResponse.json`.
- Validate input with Zod in `src/lib`, never in the route handler.
- Success `{ data }`, error `{ error: string }`. Status: 200, 201, 400, 404, 500.
