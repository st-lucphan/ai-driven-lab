# Plan: FE-19 — Highlight overdue tasks

Status: Approved (by Luc Phan, 2026-12-21)

## Context

FE-18 added an optional `dueDate` (`YYYY-MM-DD`) shown as "Due 25 Dec". FE-19 makes open tasks whose due date is before today stand out. The ticket says "error colour token", but `globals.css` has no `--color-error`; the error/danger set is `--color-danger`, `--color-danger-bg`, `--color-danger-border` (light + dark). I'll use those and add no new tokens.

## Goal

An open task with a due date before today shows its "Due …" line in the danger colour plus an "Overdue" label. Done tasks and tasks due today or later look as they do now.

## Affected files

- `src/lib/dueDate.ts` · modify · add pure `isOverdue(task: { done: boolean; dueDate?: string }, today: string): boolean` (open + dueDate set + `dueDate < today`, string compare is safe for ISO dates) and `todayISO(now = new Date()): string`
- `src/lib/dueDate.test.ts` · modify · isOverdue / todayISO tests
- `src/app/page.tsx` · modify · compute `today = todayISO()` once on the server, pass to `TaskList`
- `src/components/TaskList/TaskList.tsx` · modify · accept optional `today?: string`, forward to `TaskItem`
- `src/components/TaskItem/TaskItem.tsx` · modify · optional `today?: string` prop; overdue = `!done && isOverdue(...)` using the **live** `done` state, so ticking the box removes the highlight immediately; render `<span class=overdue>Overdue</span>` next to the due text
- `src/components/TaskItem/TaskItem.module.css` · modify · `.dueOverdue` (colour `var(--color-danger)`) and `.badge` (danger text/bg/border tokens, `--radius-sm`)
- `src/components/TaskItem/TaskItem.test.tsx` · modify · overdue cases

Why `today` comes from the server: TaskItem is a client component; computing "today" there would differ between SSR and the browser around midnight/timezones (hydration mismatch). Trade-off: "today" is the server's date, not the viewer's.

## Component tree / data flow

```
Home (Server) today = todayISO() → TaskList today → TaskItem today
TaskItem: overdue = !done && isOverdue(task, today)
  → "Due 20 Dec" in danger colour + "Overdue" label
```

## Implementation steps

1. Write the failing tests (dueDate, TaskItem).
2. Add `isOverdue` / `todayISO` to `src/lib/dueDate.ts`.
3. Thread `today` through page → TaskList → TaskItem; add label + CSS.
4. Run `pnpm lint && pnpm exec tsc --noEmit && pnpm test`.

## Acceptance criteria

- [ ] Open task, due 2026-12-20, today 2026-12-21 → shows "Overdue".
- [ ] Open task due today (2026-12-21) → no "Overdue".
- [ ] Open task due in the future, or with no due date → no "Overdue".
- [ ] Done task with a past due date → no "Overdue".
- [ ] Ticking an overdue task removes "Overdue"; unticking a done past-due task adds it.
- [ ] Colours come only from `--color-danger*` tokens (light and dark); no hex values.
- [ ] Checkbox accessible name is still just the title.

## Test strategy

| Acceptance criterion                | Test that proves it                                                                             |
| ----------------------------------- | ----------------------------------------------------------------------------------------------- |
| Past / today / future / none / done | `dueDate.test.ts` · "isOverdue" cases                                                           |
| Label shown for open past-due       | `TaskItem.test.tsx` · "shows an Overdue label for an open task due before today"                |
| Not shown for today, future, done   | `TaskItem.test.tsx` · "does not show Overdue when due today", "…when done", "…when no due date" |
| Toggle updates label                | `TaskItem.test.tsx` · "removes the Overdue label once the task is checked"                      |
| Checkbox name                       | existing labelled-checkbox test                                                                 |

## Out of scope

- Sorting or filtering by overdue; counts of overdue tasks.
- Viewer-timezone "today"; editing due dates.
- New design tokens.
