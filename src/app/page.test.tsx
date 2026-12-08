import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Task } from "@/lib/tasks";
import Home from "./page";

const { listTasks } = vi.hoisted(() => ({ listTasks: vi.fn<() => Promise<Task[]>>() }));
vi.mock("@/lib/tasks", () => ({ listTasks }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

async function renderHome() {
  render(await Home());
}

describe("Home page", () => {
  beforeEach(() => {
    listTasks.mockReset();
  });

  it("shows the page heading", async () => {
    listTasks.mockResolvedValue([]);
    await renderHome();
    expect(screen.getByRole("heading", { level: 1, name: "Task Manager" })).toBeInTheDocument();
  });

  it("shows the total number of tasks next to the heading", async () => {
    listTasks.mockResolvedValue([
      { id: "1", title: "Write tests", done: false, createdAt: "2026-12-08T00:00:00.000Z" },
      { id: "2", title: "Ship it", done: true, createdAt: "2026-12-08T00:00:00.000Z" },
    ]);
    await renderHome();
    const heading = screen.getByRole("heading", { level: 1, name: "Task Manager" });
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
    expect(screen.getByRole("button", { name: "Add task" })).toBeInTheDocument();
  });

  it("shows an empty message when there are no tasks", async () => {
    listTasks.mockResolvedValue([]);
    await renderHome();
    expect(screen.getByText(/no tasks yet/i)).toBeInTheDocument();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });

  it("lists every task by title", async () => {
    listTasks.mockResolvedValue([
      { id: "1", title: "Write tests", done: false, createdAt: "2026-12-08T00:00:00.000Z" },
      { id: "2", title: "Ship it", done: true, createdAt: "2026-12-08T00:00:00.000Z" },
    ]);
    await renderHome();
    const items = screen.getAllByRole("listitem");
    expect(items.map((item) => item.textContent)).toEqual(["Write tests", "Ship it"]);
    expect(screen.queryByText(/no tasks yet/i)).not.toBeInTheDocument();
  });
});
