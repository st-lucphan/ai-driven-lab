# Plan: FE-13 — Mark a task done with a checkbox

Status: Approved (2026-12-16)

## Context

Tasks have a `done` flag. The Open / Done tabs (FE-11) and the badge already use it, but nothing in the UI can change it: every task stays open forever. FE-13 puts a checkbox on each task and adds `PATCH /api/tasks/:id` to save the change. The page stays server-rendered. Only `TaskItem` becomes a client component: it calls the API, then `router.refresh()`. That is the same pattern `AddTaskForm` uses.

## Goal

Each task row has a checkbox labelled with the task's title. Ticking it saves `done: true` through `PATCH /api/tasks/:id`, the title is struck through, and the list, tabs and badge update. Unticking it reverts the change.

## Affected files

- `src/lib/tasks.ts` · modify · add `TaskPatch = z.object({ done: z.boolean() }).strict()` and `updateTask(id: string, input: unknown): Promise<Task | null>`. It parses with `TaskPatch`, reads the tasks with `listTasks()`, returns `null` when no task has that id, and otherwise saves the tasks with `saveTasks()` and returns the updated task
- `src/lib/tasks.test.ts` · modify · tests for `updateTask`
- `src/app/api/tasks/[id]/route.ts` · create · `PATCH(request, { params }: { params: Promise<{ id: string }> })`. A thin handler that follows `.claude/rules/api.md`: parse the JSON → `updateTask` → `{ data }` 200; `null` → `{ error: "Task not found" }` 404; a `ZodError`, or a body that is not JSON → `{ error }` 400; anything else → 500
- `src/app/api/tasks/[id]/route.test.ts` · create · route tests with `updateTask` mocked
- `src/components/TaskItem/TaskItem.tsx` · modify · add `"use client"`. Render `<label><input type="checkbox" checked={done} /> <span>{title}</span></label>`. Keep `done` in local state for an optimistic update. On change: set the new state, disable the checkbox, send `fetch(PATCH /api/tasks/${id}, { done })`. If the request succeeds, call `router.refresh()`. If it fails, revert the checkbox and show "Could not update the task. Please try again." with `role="alert"`. Import `Task` from `@/lib/taskFilters`, which uses no Node APIs (lesson learned in FE-12)
- `src/components/TaskItem/TaskItem.test.tsx` · modify · mock `fetch` and `next/navigation`
- `src/components/TaskItem/TaskItem.module.css` · modify · checkbox and label layout, `.done` title (`text-decoration: line-through` and the muted token colour), checkbox `:focus-visible`. Use existing tokens only
- `src/components/TaskList/TaskList.test.tsx` · modify · add a `next/navigation` mock, because `TaskItem` now calls `useRouter`

`page.test.tsx` already mocks `useRouter` with `refresh`, and `li.textContent` stays equal to the title, so it should pass unchanged. If it doesn't, stop and ask before touching it.

## Component tree / data flow

```
Home (Server) → TaskList (Server) → TaskItem{task} (client)
  checkbox change → optimistic setDone → PATCH /api/tasks/:id {done}
     ├─ 200 → router.refresh() → Home re-reads listTasks(), re-filters, badge/tabs update
     └─ error → revert setDone, show role="alert" message
PATCH route → updateTask(id, body) → TaskPatch.parse → listTasks → saveTasks → Task | null
```

On a filtered tab (e.g. `?status=open`), a task you tick leaves the list after the refresh. This is expected.

## Implementation steps

1. Write the failing tests: `tasks.test.ts`, `route.test.ts`, `TaskItem.test.tsx`, and add the router mock to `TaskList.test.tsx`.
2. Add `TaskPatch` and `updateTask` to `src/lib/tasks.ts`.
3. Create `src/app/api/tasks/[id]/route.ts`.
4. Turn `TaskItem` into a client component with the checkbox, the optimistic update and the error state, and add its CSS.
5. Run `pnpm lint && pnpm exec tsc --noEmit && pnpm test`.

## Acceptance criteria

- [x] Each task renders a checkbox whose accessible name is the task title. It is checked when `done` is true.
- [x] Ticking it sends `PATCH /api/tasks/<id>` with body `{"done":true}` and calls `router.refresh()` on success. Unticking it sends `{"done":false}`.
- [x] The checkbox is disabled while the request is in flight.
- [x] When the request fails (not ok, or a network error), the checkbox reverts and "Could not update the task. Please try again." appears with `role="alert"`.
- [x] A done task's title gets the struck-through `.done` style.
- [x] `PATCH /api/tasks/<id>` with `{"done":true}` → 200 `{ data: <task with done true> }`, saved to the data file.
- [x] Unknown id → 404 `{ error: "Task not found" }`.
- [x] Body `{"done":"yes"}`, `{}`, `{"done":true,"title":"x"}` or text that is not JSON → 400 `{ error: string }`.

## Test strategy

| Acceptance criterion            | Test that proves it                                                                                                                                         |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Labelled checkbox reflects done | `TaskItem.test.tsx` · "renders a checkbox labelled with the title, checked when done"                                                                       |
| PATCH + refresh on tick/untick  | `TaskItem.test.tsx` · "marks the task done and refreshes the page"; "marks a done task open again"                                                          |
| Disabled while saving           | `TaskItem.test.tsx` · "disables the checkbox while saving"                                                                                                  |
| Revert + alert on failure       | `TaskItem.test.tsx` · "reverts and shows an error when the update fails"; "…when the network fails"                                                         |
| Strike-through                  | `TaskItem.test.tsx` · "styles a done task's title as completed" (checks the class on the title span)                                                        |
| updateTask persists             | `tasks.test.ts` · "updates done and persists it"; "returns null for an unknown id"; "rejects a non-boolean or extra field"                                  |
| Route 200/404/400               | `route.test.ts` · "returns the updated task"; "returns 404 for an unknown id"; "returns 400 for an invalid body"; "returns 400 for a body that is not JSON" |

## Out of scope

- Editing the title, or deleting tasks (`TaskPatch` accepts only `done`).
- Bulk actions ("mark all done").
- Locking `.data/tasks.json` against concurrent writes.
- Keeping a ticked task visible on a filtered tab until you navigate away.
- Changing how `POST /api/tasks` handles a body that is not JSON.
