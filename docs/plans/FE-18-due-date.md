# Plan: FE-18 — Optional due date on tasks

Status: Approved (by Luc Phan, 2026-12-21)

## Context

Tasks only have a title and a `done` flag. FE-18 adds an optional due date: a date input in `AddTaskForm`, saved through `POST /api/tasks` (validated with Zod, `YYYY-MM-DD`), and shown in `TaskItem` as "Due 25 Dec". Same pattern as before: Zod in `src/lib`, thin route, client components call the API then `router.refresh()`.

## Goal

A user can pick an optional due date when adding a task; the task row then shows "Due 25 Dec". Tasks without a date look as they do today.

## Affected files

- `src/lib/dueDate.ts` · create · client-safe (no Node APIs). `DueDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)` refined to a real calendar date (rejects `2026-02-30`), message "Due date must be a valid YYYY-MM-DD date". `formatDueDate("2026-12-25") → "25 Dec"` using a fixed month-name array and string parsing (no `Date`/`Intl`, so no timezone shift)
- `src/lib/dueDate.test.ts` · create · schema + formatter tests
- `src/lib/taskFilters.ts` · modify · `Task` gets `dueDate?: string`
- `src/lib/tasks.ts` · modify · `TaskInput` gets `dueDate: DueDate.optional()`; `createTask` stores `dueDate` only when provided
- `src/lib/tasks.test.ts` · modify · createTask with/without/invalid dueDate
- `src/app/api/tasks/route.ts` · no change expected (ZodError → 400 already handled)
- `src/components/AddTaskForm/AddTaskForm.tsx` · modify · labelled `<input type="date" name="dueDate">` ("Due date (optional)"), state `dueDate`; send `{ title, dueDate }` with `dueDate` omitted when empty; clear it on success
- `src/components/AddTaskForm/AddTaskForm.module.css` · modify · layout for the date field, existing tokens only, `:focus-visible`
- `src/components/AddTaskForm/AddTaskForm.test.tsx` · modify · date tests
- `src/components/TaskItem/TaskItem.tsx` · modify · when `task.dueDate` is set render `<span>Due {formatDueDate(...)}</span>` (inside the label so `li` still reads naturally; checkbox accessible name stays the title — put it outside the `<label>` to keep that)
- `src/components/TaskItem/TaskItem.module.css` · modify · muted `.due` style
- `src/components/TaskItem/TaskItem.test.tsx` · modify · "Due 25 Dec" tests

## Component tree / data flow

```
AddTaskForm (client) → POST /api/tasks {title, dueDate?}
  → createTask → TaskInput.parse (DueDate optional) → saveTasks → 201 { data }
  → invalid date → ZodError → 400 { error } (shown by existing role="alert")
Home (Server) → TaskList → TaskItem → formatDueDate(task.dueDate) → "Due 25 Dec"
```

## Implementation steps

1. Write the failing tests (dueDate, tasks, AddTaskForm, TaskItem).
2. Create `src/lib/dueDate.ts`; extend `Task` and `TaskInput`/`createTask`.
3. Update `AddTaskForm` + CSS.
4. Update `TaskItem` + CSS.
5. Run `pnpm lint && pnpm exec tsc --noEmit && pnpm test`.

## Acceptance criteria

- [ ] `POST /api/tasks {"title":"x","dueDate":"2026-12-25"}` → 201, task has `dueDate: "2026-12-25"`.
- [ ] Omitting `dueDate` → 201, task has no `dueDate`.
- [ ] `dueDate` of `"25/12/2026"`, `"2026-02-30"`, `""` or a non-string → 400 `{ error: string }`.
- [ ] AddTaskForm has a date input labelled "Due date (optional)"; submitting with a date sends it in the body, without one omits the key.
- [ ] The date input is cleared after a successful add.
- [ ] A task with `dueDate: "2026-12-25"` shows "Due 25 Dec"; a task without shows no "Due" text.
- [ ] The task checkbox's accessible name is still just the title.

## Test strategy

| Acceptance criterion    | Test that proves it                                                                                                             |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Valid date stored       | `tasks.test.ts` · "stores a valid due date"                                                                                     |
| Omitted date            | `tasks.test.ts` · "creates a task without a due date"                                                                           |
| Invalid dates rejected  | `dueDate.test.ts` · "rejects malformed and impossible dates"; `tasks.test.ts` · "rejects an invalid due date"                   |
| Form sends / omits date | `AddTaskForm.test.tsx` · "sends the due date when chosen"; "omits the due date when empty"                                      |
| Input cleared           | `AddTaskForm.test.tsx` · "clears the due date after adding"                                                                     |
| "Due 25 Dec"            | `dueDate.test.ts` · "formats 2026-12-25 as 25 Dec"; `TaskItem.test.tsx` · "shows the due date"; "shows no due date when absent" |
| Checkbox name           | `TaskItem.test.tsx` · existing labelled-checkbox test still passes                                                              |

## Out of scope

- Editing/removing a due date after creation (`TaskPatch` stays `done` only).
- Overdue highlighting, sorting or filtering by date.
- Showing the year, or locale-specific formatting.
- Past dates are allowed.
