import { rmSync } from "fs";
import path from "path";
import { beforeEach, describe, expect, it } from "vitest";
import { createTask, filterTasks, listTasks, parseStatus, type Task } from "./tasks";

beforeEach(() => {
  rmSync(path.join(process.cwd(), ".data"), { recursive: true, force: true });
});

describe("tasks", () => {
  it("returns an empty list when no data exists", async () => {
    expect(await listTasks()).toEqual([]);
  });

  it("creates a task with a trimmed title", async () => {
    const task = await createTask({ title: "  Write CLAUDE.md  " });
    expect(task.title).toBe("Write CLAUDE.md");
    expect(task.done).toBe(false);
    expect(await listTasks()).toHaveLength(1);
  });

  it("rejects an empty title", async () => {
    await expect(createTask({ title: "   " })).rejects.toThrow();
  });
});

const sample: Task[] = [
  { id: "1", title: "Write tests", done: false, createdAt: "2026-12-08T00:00:00.000Z" },
  { id: "2", title: "Ship it", done: true, createdAt: "2026-12-08T00:00:00.000Z" },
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
