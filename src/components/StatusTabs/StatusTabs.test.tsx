import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { StatusTabs } from "./StatusTabs";

describe("StatusTabs", () => {
  it("renders All, Open and Done links in a filter nav", () => {
    render(<StatusTabs active="all" />);
    const nav = screen.getByRole("navigation", { name: "Filter tasks" });
    const links = within(nav).getAllByRole("link");
    expect(links.map((link) => link.textContent)).toEqual([
      "All",
      "Open",
      "Done",
    ]);
  });

  it("links each tab to its status URL", () => {
    render(<StatusTabs active="all" />);
    expect(screen.getByRole("link", { name: "All" })).toHaveAttribute(
      "href",
      "/",
    );
    expect(screen.getByRole("link", { name: "Open" })).toHaveAttribute(
      "href",
      "/?status=open",
    );
    expect(screen.getByRole("link", { name: "Done" })).toHaveAttribute(
      "href",
      "/?status=done",
    );
  });

  it("marks the active tab as the current page", () => {
    render(<StatusTabs active="open" />);
    expect(screen.getByRole("link", { name: "Open" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "All" })).not.toHaveAttribute(
      "aria-current",
    );
    expect(screen.getByRole("link", { name: "Done" })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("marks the Done tab as the current page when done is active", () => {
    render(<StatusTabs active="done" />);
    expect(screen.getByRole("link", { name: "Done" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "All" })).not.toHaveAttribute(
      "aria-current",
    );
    expect(screen.getByRole("link", { name: "Open" })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("keeps the search query in each tab link", () => {
    render(<StatusTabs active="all" query="foo" />);
    expect(screen.getByRole("link", { name: "All" })).toHaveAttribute(
      "href",
      "/?q=foo",
    );
    expect(screen.getByRole("link", { name: "Open" })).toHaveAttribute(
      "href",
      "/?status=open&q=foo",
    );
    expect(screen.getByRole("link", { name: "Done" })).toHaveAttribute(
      "href",
      "/?status=done&q=foo",
    );
  });
});
