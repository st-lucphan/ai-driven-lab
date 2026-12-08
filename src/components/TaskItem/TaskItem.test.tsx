import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Task } from "@/lib/tasks";
import { TaskItem } from "./TaskItem";

const task: Task = {
  id: "1",
  title: "Write tests",
  done: false,
  createdAt: "2026-12-08T00:00:00.000Z",
};

function renderInList(ui: React.ReactElement) {
  return render(<ul>{ui}</ul>);
}

describe("TaskItem", () => {
  it("renders the task title as a list item", () => {
    renderInList(<TaskItem task={task} />);
    expect(screen.getByRole("listitem")).toHaveTextContent("Write tests");
  });

  it("renders a completed task the same way", () => {
    renderInList(<TaskItem task={{ ...task, done: true }} />);
    expect(screen.getByRole("listitem")).toHaveTextContent("Write tests");
  });
});
