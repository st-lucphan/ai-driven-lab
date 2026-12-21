# ai-driven-lab

Small Task Manager app (Next.js 15 + TypeScript) — starting point for the AI-Driven Development L1–L5 lab.
No AI tooling, hooks or CI is configured yet: you add them level by level.

## Requirements

- Node.js 18.18+
- pnpm (via Corepack: `corepack enable`)

## Run

```bash
pnpm install
pnpm dev        # http://localhost:3000
pnpm test
pnpm lint
pnpm build
```

## API

- `GET /api/tasks` → `{ data: Task[] }`
- `POST /api/tasks` with `{ "title": "..." }` → `201 { data: Task }`, or `400 { error }`

Data is stored in `.data/tasks.json`.
