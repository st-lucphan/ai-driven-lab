import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TaskCount } from "./TaskCount";

describe("TaskCount", () => {
  it("shows the number of tasks in a status region", () => {
    render(<TaskCount count={3} />);
    expect(screen.getByRole("status")).toHaveTextContent("3 tasks");
  });

  it("uses the singular for one task", () => {
    render(<TaskCount count={1} />);
    expect(screen.getByRole("status")).toHaveTextContent(/^1 task$/);
  });

  it("shows zero tasks when the list is empty", () => {
    render(<TaskCount count={0} />);
    expect(screen.getByRole("status")).toHaveTextContent("0 tasks");
  });
});
