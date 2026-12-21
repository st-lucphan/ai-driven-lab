import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EmptyState } from "./EmptyState";

describe("EmptyState", () => {
  it("shows the message as a heading", () => {
    render(<EmptyState message="No tasks yet" />);
    expect(
      screen.getByRole("heading", { name: "No tasks yet" }),
    ).toBeInTheDocument();
  });

  it("shows the hint below the message", () => {
    render(
      <EmptyState message="No tasks yet" hint="Add one to get started." />,
    );
    expect(screen.getByText("Add one to get started.")).toBeInTheDocument();
  });

  it("renders only the message when no hint is given", () => {
    const { container } = render(<EmptyState message="No tasks yet" />);
    expect(container).toHaveTextContent(/^No tasks yet$/);
  });
});
