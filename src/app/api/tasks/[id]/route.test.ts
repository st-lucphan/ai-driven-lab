import { beforeEach, describe, expect, it, vi } from "vitest";
import { ZodError } from "zod";
import { PATCH } from "./route";

const { updateTask } = vi.hoisted(() => ({ updateTask: vi.fn() }));
vi.mock("@/lib/tasks", () => ({ updateTask }));

const task = {
  id: "1",
  title: "Ship it",
  done: true,
  createdAt: "2026-12-08T00:00:00.000Z",
};

function patch(id: string, body: string) {
  return PATCH(
    new Request(`http://localhost/api/tasks/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body,
    }),
    { params: Promise.resolve({ id }) },
  );
}

describe("PATCH /api/tasks/:id", () => {
  beforeEach(() => {
    updateTask.mockReset();
  });

  it("returns the updated task", async () => {
    updateTask.mockResolvedValue(task);
    const response = await patch("1", JSON.stringify({ done: true }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ data: task });
    expect(updateTask).toHaveBeenCalledWith("1", { done: true });
  });

  it("returns 404 for an unknown id", async () => {
    updateTask.mockResolvedValue(null);
    const response = await patch("missing", JSON.stringify({ done: true }));
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: "Task not found" });
  });

  it("returns 400 for an invalid body", async () => {
    updateTask.mockRejectedValue(
      new ZodError([
        {
          code: "custom",
          message: "Invalid input",
          path: ["done"],
          input: "yes",
        },
      ]),
    );
    const response = await patch("1", JSON.stringify({ done: "yes" }));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Invalid input" });
  });

  it("returns 400 for a body that is not JSON", async () => {
    const response = await patch("1", "not json");
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: "Request body must be JSON",
    });
    expect(updateTask).not.toHaveBeenCalled();
  });

  it("returns 500 when saving fails", async () => {
    updateTask.mockRejectedValue(new Error("disk full"));
    const response = await patch("1", JSON.stringify({ done: true }));
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "Internal error" });
  });
});
