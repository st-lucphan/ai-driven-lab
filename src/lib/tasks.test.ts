import { rmSync } from "fs";
import path from "path";
import { beforeEach, describe, expect, it } from "vitest";
import { createTask, listTasks, updateTask } from "./tasks";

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

describe("updateTask", () => {
  it("updates done and persists it", async () => {
    const task = await createTask({ title: "Ship it" });
    const updated = await updateTask(task.id, { done: true });
    expect(updated).toEqual({ ...task, done: true });
    expect(await listTasks()).toEqual([{ ...task, done: true }]);
  });

  it("returns null for an unknown id", async () => {
    await createTask({ title: "Ship it" });
    expect(await updateTask("missing", { done: true })).toBeNull();
  });

  it("rejects a non-boolean or extra field", async () => {
    const task = await createTask({ title: "Ship it" });
    await expect(updateTask(task.id, { done: "yes" })).rejects.toThrow();
    await expect(updateTask(task.id, {})).rejects.toThrow();
    await expect(updateTask(task.id, { done: true, title: "x" })).rejects.toThrow();
    expect((await listTasks())[0]?.done).toBe(false);
  });
});
