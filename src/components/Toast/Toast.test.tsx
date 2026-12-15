import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Toast } from "./Toast";

describe("Toast", () => {
  it("shows the message as a status", () => {
    render(<Toast message="Task created" />);
    expect(screen.getByRole("status")).toHaveTextContent("Task created");
  });
});
