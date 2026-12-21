import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Task } from "@/lib/tasks";
import Home from "./page";

const { listTasks } = vi.hoisted(() => ({
  listTasks: vi.fn<() => Promise<Task[]>>(),
}));
vi.mock("@/lib/tasks", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/tasks")>()),
  listTasks,
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), replace: vi.fn() }),
}));

const twoTasks: Task[] = [
  {
    id: "1",
    title: "Write tests",
    done: false,
    createdAt: "2026-12-08T00:00:00.000Z",
  },
  {
    id: "2",
    title: "Ship it",
    done: true,
    createdAt: "2026-12-08T00:00:00.000Z",
  },
];

async function renderHome(
  searchParams: { status?: string | string[]; q?: string | string[] } = {},
) {
  render(await Home({ searchParams: Promise.resolve(searchParams) }));
}

describe("Home page", () => {
  beforeEach(() => {
    listTasks.mockReset();
  });

  it("shows the page heading", async () => {
    listTasks.mockResolvedValue([]);
    await renderHome();
    expect(
      screen.getByRole("heading", { level: 1, name: "Task Manager" }),
    ).toBeInTheDocument();
  });

  it("shows the total number of tasks next to the heading", async () => {
    listTasks.mockResolvedValue([
      {
        id: "1",
        title: "Write tests",
        done: false,
        createdAt: "2026-12-08T00:00:00.000Z",
      },
      {
        id: "2",
        title: "Ship it",
        done: true,
        createdAt: "2026-12-08T00:00:00.000Z",
      },
    ]);
    await renderHome();
    const heading = screen.getByRole("heading", {
      level: 1,
      name: "Task Manager",
    });
    const count = screen.getByRole("status");
    expect(count).toHaveTextContent("2 tasks");
    expect(heading.parentElement).toContainElement(count);
  });

  it("shows zero tasks when there are none", async () => {
    listTasks.mockResolvedValue([]);
    await renderHome();
    expect(screen.getByRole("status")).toHaveTextContent("0 tasks");
  });

  it("shows the add task form", async () => {
    listTasks.mockResolvedValue([]);
    await renderHome();
    expect(screen.getByLabelText("Title")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Add task" }),
    ).toBeInTheDocument();
  });

  it("shows an empty message when there are no tasks", async () => {
    listTasks.mockResolvedValue([]);
    await renderHome();
    expect(screen.getByText(/no tasks yet/i)).toBeInTheDocument();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });

  it("lists every task by title", async () => {
    listTasks.mockResolvedValue([
      {
        id: "1",
        title: "Write tests",
        done: false,
        createdAt: "2026-12-08T00:00:00.000Z",
      },
      {
        id: "2",
        title: "Ship it",
        done: true,
        createdAt: "2026-12-08T00:00:00.000Z",
      },
    ]);
    await renderHome();
    const items = screen.getAllByRole("listitem");
    expect(items.map((item) => item.textContent)).toEqual([
      "Write tests",
      "Ship it",
    ]);
    expect(screen.queryByText(/no tasks yet/i)).not.toBeInTheDocument();
  });

  it("shows the filter tabs with All current by default", async () => {
    listTasks.mockResolvedValue(twoTasks);
    await renderHome();
    expect(
      screen.getByRole("navigation", { name: "Filter tasks" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "All" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("lists only open tasks when status is open", async () => {
    listTasks.mockResolvedValue(twoTasks);
    await renderHome({ status: "open" });
    const items = screen.getAllByRole("listitem");
    expect(items.map((item) => item.textContent)).toEqual(["Write tests"]);
    expect(screen.getByRole("link", { name: "Open" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("shows 1 of 2 tasks on the Done tab", async () => {
    listTasks.mockResolvedValue(twoTasks);
    await renderHome({ status: "done" });
    const items = screen.getAllByRole("listitem");
    expect(items.map((item) => item.textContent)).toEqual(["Ship it"]);
    expect(screen.getByRole("status")).toHaveTextContent("1 of 2 tasks");
    expect(screen.getByRole("link", { name: "Done" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("treats an unknown status like All", async () => {
    listTasks.mockResolvedValue(twoTasks);
    await renderHome({ status: "foo" });
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByRole("link", { name: "All" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("shows a filter-specific empty state when nothing matches", async () => {
    listTasks.mockResolvedValue([twoTasks[0]!]);
    await renderHome({ status: "done" });
    expect(
      screen.getByRole("heading", { name: "No done tasks" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Show all tasks" }),
    ).toHaveAttribute("href", "/");
  });

  it("shows an empty search box by default", async () => {
    listTasks.mockResolvedValue(twoTasks);
    await renderHome();
    expect(screen.getByRole("searchbox", { name: "Search tasks" })).toHaveValue(
      "",
    );
  });

  it("lists only tasks matching the search, ignoring case", async () => {
    listTasks.mockResolvedValue(twoTasks);
    await renderHome({ q: "SHIP" });
    const items = screen.getAllByRole("listitem");
    expect(items.map((item) => item.textContent)).toEqual(["Ship it"]);
    expect(screen.getByRole("searchbox", { name: "Search tasks" })).toHaveValue(
      "SHIP",
    );
    expect(screen.getByRole("link", { name: "Open" })).toHaveAttribute(
      "href",
      "/?status=open&q=SHIP",
    );
  });

  it("applies status and search together", async () => {
    listTasks.mockResolvedValue([
      ...twoTasks,
      {
        id: "3",
        title: "Ship docs",
        done: false,
        createdAt: "2026-12-08T00:00:00.000Z",
      },
    ]);
    await renderHome({ status: "done", q: "ship" });
    const items = screen.getAllByRole("listitem");
    expect(items.map((item) => item.textContent)).toEqual(["Ship it"]);
    expect(screen.getByRole("status")).toHaveTextContent("1 of 3 tasks");
  });

  it("shows a no-match empty state for a search", async () => {
    listTasks.mockResolvedValue(twoTasks);
    await renderHome({ q: "foo" });
    expect(
      screen.getByRole("heading", { name: 'No tasks match "foo"' }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Clear search" })).toHaveAttribute(
      "href",
      "/",
    );
  });

  it("treats a repeated q param as no search", async () => {
    listTasks.mockResolvedValue(twoTasks);
    await renderHome({ q: ["a", "b"] });
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });
});
