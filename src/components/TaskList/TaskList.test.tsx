import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Task } from "@/lib/tasks";
import { TaskList } from "./TaskList";

const tasks: Task[] = [
  { id: "1", title: "Write tests", done: false, createdAt: "2026-12-08T00:00:00.000Z" },
  { id: "2", title: "Ship it", done: true, createdAt: "2026-12-08T00:00:00.000Z" },
];

describe("TaskList", () => {
  it("renders one list item per task, in order", () => {
    render(<TaskList tasks={tasks} />);
    const items = screen.getAllByRole("listitem");
    expect(items.map((item) => item.textContent)).toEqual(["Write tests", "Ship it"]);
  });

  it("does not show the empty message when there are tasks", () => {
    render(<TaskList tasks={tasks} />);
    expect(screen.queryByText(/no tasks yet/i)).not.toBeInTheDocument();
  });

  it("shows the empty state with a hint and no list when there are no tasks", () => {
    render(<TaskList tasks={[]} />);
    expect(screen.getByRole("heading", { name: /no tasks yet/i })).toBeInTheDocument();
    expect(screen.getByText(/use the form above/i)).toBeInTheDocument();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });
});
