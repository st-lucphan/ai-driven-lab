import { describe, expect, it } from "vitest";
import {
  filterTasks,
  parseQuery,
  parseStatus,
  searchTasks,
  tasksHref,
  type Task,
} from "./taskFilters";

const sample: Task[] = [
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

describe("parseStatus", () => {
  it("accepts all, open and done", () => {
    expect(parseStatus("all")).toBe("all");
    expect(parseStatus("open")).toBe("open");
    expect(parseStatus("done")).toBe("done");
  });

  it("falls back to all for unknown values", () => {
    expect(parseStatus(undefined)).toBe("all");
    expect(parseStatus("foo")).toBe("all");
    expect(parseStatus(["open", "done"])).toBe("all");
  });
});

describe("filterTasks", () => {
  it("returns every task for all", () => {
    expect(filterTasks(sample, "all")).toEqual(sample);
  });

  it("returns only open tasks for open", () => {
    expect(filterTasks(sample, "open").map((t) => t.id)).toEqual(["1"]);
  });

  it("returns only done tasks for done", () => {
    expect(filterTasks(sample, "done").map((t) => t.id)).toEqual(["2"]);
  });
});

describe("parseQuery", () => {
  it("returns the trimmed search term", () => {
    expect(parseQuery("  ship ")).toBe("ship");
  });

  it("falls back to empty for non-strings", () => {
    expect(parseQuery(undefined)).toBe("");
    expect(parseQuery(["a", "b"])).toBe("");
    expect(parseQuery(42)).toBe("");
  });

  it("falls back to empty for overly long terms", () => {
    expect(parseQuery("x".repeat(201))).toBe("");
  });
});

describe("searchTasks", () => {
  it("returns every task for an empty query", () => {
    expect(searchTasks(sample, "")).toEqual(sample);
  });

  it("matches titles ignoring case", () => {
    expect(searchTasks(sample, "SHIP").map((t) => t.id)).toEqual(["2"]);
    expect(searchTasks(sample, "te").map((t) => t.id)).toEqual(["1"]);
  });

  it("returns nothing when no title matches", () => {
    expect(searchTasks(sample, "deploy")).toEqual([]);
  });
});

describe("tasksHref", () => {
  it("omits all and empty query", () => {
    expect(tasksHref({ status: "all" })).toBe("/");
    expect(tasksHref({ status: "all", query: "" })).toBe("/");
  });

  it("includes status and query when set", () => {
    expect(tasksHref({ status: "open" })).toBe("/?status=open");
    expect(tasksHref({ status: "all", query: "foo" })).toBe("/?q=foo");
    expect(tasksHref({ status: "done", query: "foo bar" })).toBe(
      "/?status=done&q=foo+bar",
    );
  });
});
