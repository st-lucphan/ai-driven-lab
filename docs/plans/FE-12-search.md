# Plan: FE-12 — Search tasks by title

Status: Approved (by Luc Phan, 2026-12-16)

## Context

FE-11 added All / Open / Done tabs driven by `?status`. Even with a filter applied, you still have to scan the list by eye to find a task. FE-12 adds a search box that narrows the list by title. The search term lives in `?q`, the same way `?status` does, so a search can be bookmarked and reloaded. Filtering stays on the server in `page.tsx`. The search box is the only new client component, and the only job it has is to update the URL 300 ms after you stop typing.

## Goal

You type in "Search tasks". 300 ms after the last keystroke, the URL becomes `/?q=<term>` (keeping `status`), and the list, count badge and empty state show only the tasks whose title contains the term, ignoring case.

## Affected files

- `src/lib/tasks.ts` · modify · re-export `@/lib/taskFilters` (see below). Originally planned to add `SearchQuery` Zod schema (`z.string().trim().max(200).catch("")`, so arrays, missing values and invalid values all become `""`), `parseQuery(value: unknown): string`, `searchTasks(tasks, query)` (case-insensitive substring match on `title`; an empty query returns every task) and `tasksHref({ status, query })` (builds `/`, `/?status=open`, `/?q=foo`, `/?status=open&q=foo` with `URLSearchParams`, leaving out `status=all` and an empty `q`)
- `src/lib/tasks.test.ts` · modify · keep only the storage tests; the filter/search tests move to `taskFilters.test.ts`
- `src/lib/taskFilters.ts` · create · _(added during release-check, approved by Luc Phan)_ move `Task`, `TaskStatus`, `parseStatus`, `filterTasks`, `SearchQuery`, `parseQuery`, `searchTasks` and `tasksHref` here, with no Node imports. `SearchBox` is a Client Component, and importing `tasks.ts` (which uses `fs`) broke `pnpm build`. `tasks.ts` re-exports everything, so existing imports don't change
- `src/lib/taskFilters.test.ts` · create · _(added during release-check)_ tests for the moved helpers
- `src/components/SearchBox/SearchBox.tsx` · create · `"use client"`; a labelled `<input type="search">` ("Search tasks") inside `<form role="search">`. Props: `defaultValue: string` and `status: TaskStatus`. It keeps the text in local state, and a `useEffect` with `setTimeout(300)` calls `router.replace(tasksHref({ status, query: value.trim() }), { scroll: false })`, but only when the trimmed value differs from `defaultValue`. Submitting the form (Enter) skips the debounce and applies the search at once (`preventDefault`)
- `src/components/SearchBox/SearchBox.test.tsx` · create
- `src/components/SearchBox/SearchBox.module.css` · create · input styles that match `AddTaskForm.module.css` (tokens, `:focus-visible`)
- `src/components/StatusTabs/StatusTabs.tsx` · modify · optional `query` prop (default `""`). Hrefs come from `tasksHref` so the tabs keep `?q`
- `src/components/StatusTabs/StatusTabs.test.tsx` · modify
- `src/components/TaskList/TaskList.tsx` · modify · optional `query` prop. An empty list with a query shows `No tasks match "<q>"` and a `Clear search` link to `tasksHref({ status })`. It takes precedence over the status-only empty state
- `src/components/TaskList/TaskList.test.tsx` · modify
- `src/app/page.tsx` · modify · read `q` with `parseQuery`, apply `filterTasks` and then `searchTasks`, and render `SearchBox` (with `key={query}` so going back or forward resets its text) above `StatusTabs`
- `src/app/page.test.tsx` · modify · cases for `q`; add `replace` to the `next/navigation` mock

## Component tree / data flow

```
Home (Server, reads searchParams.status + searchParams.q)
 ├─ header: h1 · TaskCount{count: visible.length, total: tasks.length} · ThemeToggle
 ├─ AddTaskForm
 ├─ SearchBox{defaultValue: query, status, key: query}   (client) ─ 300 ms → router.replace(tasksHref)
 ├─ StatusTabs{active: status, query}                    → hrefs keep ?q
 └─ TaskList{tasks: visible, status, query}
```

`listTasks()` → `filterTasks(tasks, parseStatus(status))` → `searchTasks(…, parseQuery(q))`. `router.replace` re-renders the Server Component with the new `searchParams`. Using `replace` instead of `push` keeps each keystroke out of the browser history. `SearchBox` imports only from `@/lib/taskFilters` (no `fs`). It gets `status` as a prop and doesn't call `useSearchParams`, so it needs no `<Suspense>` boundary. There are no API or route-handler changes.

## Implementation steps

1. Write the failing tests: lib, then SearchBox, StatusTabs, TaskList, page.
2. `src/lib/tasks.ts`: add `SearchQuery`, `parseQuery`, `searchTasks` and `tasksHref`.
3. Create `SearchBox` and its CSS module (following the `new-component` skill). Test it with `vi.useFakeTimers()` and a mocked `useRouter().replace`.
4. Make `StatusTabs` build its hrefs with `tasksHref` and add the `query` prop.
5. Add `query` and the search-specific empty state to `TaskList`.
6. Wire everything up in `page.tsx`.
7. Run `pnpm lint && pnpm exec tsc --noEmit && pnpm test`.

## Acceptance criteria

- [x] `/` shows a `search` landmark with a textbox labelled "Search tasks", empty.
- [x] Typing "ship" calls `router.replace("/?q=ship", { scroll: false })` once, 300 ms after the last keystroke, and not before.
- [x] Typing on `/?status=open` replaces the URL with `/?status=open&q=ship`.
- [x] Clearing the box (or entering only spaces) replaces the URL with `/` (or `/?status=open`), without a `q` param.
- [x] Pressing Enter applies the search at once.
- [x] `/?q=SHIP` lists only tasks whose title contains "ship", ignoring case, and pre-fills the box with "SHIP".
- [x] `/?status=done&q=ship` applies both filters. The badge reads "1 of 3 tasks".
- [x] With `?q=foo`, the tab links point to `/?q=foo`, `/?status=open&q=foo` and `/?status=done&q=foo`.
- [x] No matches shows `No tasks match "foo"` and a "Clear search" link (to `/` or `/?status=<s>`). No list renders.
- [x] An array `q` (`?q=a&q=b`) is treated as no search.

## Test strategy

| Acceptance criterion             | Test that proves it                                                                                                                      |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Search landmark + label          | `SearchBox.test.tsx` · "renders a labelled search box with the current query"                                                            |
| Debounced 300 ms                 | `SearchBox.test.tsx` · "updates the URL 300 ms after typing stops" (`advanceTimersByTime(299)` → not called; `+1` → called once)         |
| Keeps status                     | `SearchBox.test.tsx` · "keeps the status filter in the URL"                                                                              |
| Clear removes q                  | `SearchBox.test.tsx` · "removes q from the URL when the box is cleared"                                                                  |
| Enter applies at once            | `SearchBox.test.tsx` · "applies the search immediately on submit"                                                                        |
| Case-insensitive match / array q | `tasks.test.ts` · "searchTasks matches titles ignoring case"; "parseQuery falls back to empty for non-strings"                           |
| Href building                    | `tasks.test.ts` · "tasksHref omits all and empty query"                                                                                  |
| Combined filters + badge         | `page.test.tsx` · "applies status and search together"                                                                                   |
| Tabs keep q                      | `StatusTabs.test.tsx` · "keeps the search query in each tab link"                                                                        |
| No-match empty state             | `TaskList.test.tsx` · "shows a no-match message with a clear search link"; `page.test.tsx` · "shows a no-match empty state for a search" |

## Out of scope

- Searching fields other than title, or fuzzy matching.
- Adding `?q` to `GET /api/tasks`.
- Highlighting the matched text.
- Keyboard shortcuts (e.g. `/` to focus the search box).
