import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SearchBox } from "./SearchBox";

const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));

function type(value: string) {
  fireEvent.change(screen.getByRole("searchbox", { name: "Search tasks" }), {
    target: { value },
  });
}

describe("SearchBox", () => {
  beforeEach(() => {
    replace.mockReset();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders a labelled search box with the current query", () => {
    render(<SearchBox defaultValue="ship" status="all" />);
    expect(screen.getByRole("search")).toBeInTheDocument();
    expect(screen.getByRole("searchbox", { name: "Search tasks" })).toHaveValue(
      "ship",
    );
  });

  it("starts empty and does not touch the URL on mount", () => {
    render(<SearchBox defaultValue="" status="all" />);
    expect(screen.getByRole("searchbox", { name: "Search tasks" })).toHaveValue(
      "",
    );
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(replace).not.toHaveBeenCalled();
  });

  it("updates the URL 300 ms after typing stops", () => {
    render(<SearchBox defaultValue="" status="all" />);
    type("s");
    act(() => {
      vi.advanceTimersByTime(200);
    });
    type("ship");
    act(() => {
      vi.advanceTimersByTime(299);
    });
    expect(replace).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(replace).toHaveBeenCalledTimes(1);
    expect(replace).toHaveBeenCalledWith("/?q=ship", { scroll: false });
  });

  it("keeps the status filter in the URL", () => {
    render(<SearchBox defaultValue="" status="open" />);
    type("ship");
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(replace).toHaveBeenCalledWith("/?status=open&q=ship", {
      scroll: false,
    });
  });

  it("removes q from the URL when the box is cleared", () => {
    render(<SearchBox defaultValue="ship" status="open" />);
    type("   ");
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(replace).toHaveBeenCalledWith("/?status=open", { scroll: false });
  });

  it("applies the search immediately on submit", () => {
    render(<SearchBox defaultValue="" status="all" />);
    type("ship");
    fireEvent.submit(screen.getByRole("search"));
    expect(replace).toHaveBeenCalledTimes(1);
    expect(replace).toHaveBeenCalledWith("/?q=ship", { scroll: false });
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(replace).toHaveBeenCalledTimes(1);
  });
});
