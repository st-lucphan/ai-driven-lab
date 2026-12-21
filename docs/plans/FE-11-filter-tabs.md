# Plan: FE-11 — All / Open / Done filter tabs

Status: Approved (by Luc Phan, 2026-12-16)

## Context

Today the home page lists every task, and you can't narrow the list. FE-11 adds All / Open / Done tabs. The active filter lives in the `?status` URL param, so a filtered view can be bookmarked, shared and reloaded, and it works with no client JS (the tabs are plain links and the page stays a Server Component).

## Goal

You pick All, Open or Done. The URL becomes `/`, `/?status=open` or `/?status=done`, and the list, count badge and empty state show only the matching tasks.

## Affected files

- `src/lib/tasks.ts` · modify · add `TaskStatus` Zod schema (`"all" | "open" | "done"`, invalid/missing → `"all"` via `.catch`), `parseStatus(value: unknown): TaskStatus`, and `filterTasks(tasks, status)`
- `src/lib/tasks.test.ts` · modify · tests for `parseStatus` and `filterTasks`
- `src/components/StatusTabs/StatusTabs.tsx` · create · `<nav aria-label="Filter tasks">` with 3 `next/link` links; the active one gets `aria-current="page"`
- `src/components/StatusTabs/StatusTabs.test.tsx` · create
- `src/components/StatusTabs/StatusTabs.module.css` · create · pill/tab styles using the tokens, with an active state and `:focus-visible`
- `src/components/TaskCount/TaskCount.tsx` · modify · optional `total` prop: when it is given and differs from `count`, render "1 of 3 tasks"
- `src/components/TaskCount/TaskCount.test.tsx` · modify
- `src/components/TaskList/TaskList.tsx` · modify · optional `status` prop (default `"all"`). If the list is empty and status ≠ all, render `EmptyState` with "No open tasks" / "No done tasks" and a `Show all tasks` link to `/` as the hint
- `src/components/TaskList/TaskList.test.tsx` · modify
- `src/app/page.tsx` · modify · read `searchParams` (Next 15: `Promise<{ status?: string | string[] }>`), call `parseStatus`, filter the tasks, then render `StatusTabs`, `TaskCount` (filtered + total) and `TaskList`
- `src/app/page.test.tsx` · modify · call `Home({ searchParams: Promise.resolve({...}) })`

## Component tree / data flow

```
Home (Server, reads searchParams.status)
 ├─ header: h1 · TaskCount{count: filtered.length, total: tasks.length} · ThemeToggle
 ├─ AddTaskForm
 ├─ StatusTabs{active: status}       → links "/", "/?status=open", "/?status=done"
 └─ TaskList{tasks: filtered, status}
```

`listTasks()` → `parseStatus(searchParams.status)` → `filterTasks(tasks, status)`. No API or route-handler changes; the filtering happens on the server, in the page.

## Implementation steps

1. Write the failing tests: lib, then StatusTabs, TaskCount, TaskList, page.
2. `src/lib/tasks.ts`: add `TaskStatus`, `parseStatus` and `filterTasks` (open = `!done`, done = `done`).
3. Add the `StatusTabs` component and CSS module (follow the `new-component` skill).
4. Extend `TaskCount` with `total`. Pluralize by total ("1 of 3 tasks", "0 of 1 task").
5. Extend `TaskList` with `status` and the filter-specific empty state.
6. Wire everything up in `page.tsx`.
7. Run `pnpm lint && pnpm exec tsc --noEmit && pnpm test`.

## Acceptance criteria

- [x] `/` shows a nav "Filter tasks" with links All, Open and Done. All has `aria-current="page"`.
- [x] `/?status=open` lists only tasks with `done: false`. The Open link is current.
- [x] `/?status=done` lists only tasks with `done: true`. The Done link is current.
- [x] An invalid or missing `status` (e.g. `?status=foo`) behaves like All.
- [x] Links point to `/`, `/?status=open` and `/?status=done`.
- [x] Badge: "3 tasks" on All, "1 of 3 tasks" on a filter.
- [x] A filter with no matches shows "No open tasks" / "No done tasks" and a "Show all tasks" link to `/`. No list renders.
- [x] `/` with zero tasks still shows "No tasks yet" and the existing hint.

## Test strategy

| Acceptance criterion         | Test that proves it                                                                                                                |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Nav + All current by default | `StatusTabs.test.tsx` · "marks the active tab as the current page"                                                                 |
| Link hrefs                   | `StatusTabs.test.tsx` · "links each tab to its status URL"                                                                         |
| Invalid status → all         | `tasks.test.ts` · "parseStatus falls back to all for unknown values"                                                               |
| Open/Done filtering          | `tasks.test.ts` · "filterTasks returns only open / only done tasks"; `page.test.tsx` · "lists only open tasks when status is open" |
| Badge text                   | `TaskCount.test.tsx` · "shows filtered of total when they differ"; `page.test.tsx` · "shows 1 of 2 tasks on the Done tab"          |
| Filter empty state           | `TaskList.test.tsx` · "shows a filter-specific message with a link back to all"                                                    |
| Global empty state unchanged | `TaskList.test.tsx` / `page.test.tsx` existing "No tasks yet" tests                                                                |

## Out of scope

- Toggling a task's done state (no UI for it exists yet).
- Adding a `?status` filter to `GET /api/tasks`.
- Keyboard tablist (`role="tab"`) behaviour: these are navigation links, not ARIA tabs.
