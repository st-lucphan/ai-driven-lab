import { rmSync } from "fs";
import path from "path";
import { beforeEach, describe, expect, it } from "vitest";
import { createTask, listTasks } from "./tasks";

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
