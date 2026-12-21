import { randomUUID } from "crypto";
import { promises as fs } from "fs";
import path from "path";
import { z } from "zod";
import { DueDate } from "@/lib/dueDate";
import type { Task } from "@/lib/taskFilters";

export const TaskInput = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  dueDate: DueDate.optional(),
});

export const TaskPatch = z.object({ done: z.boolean() }).strict();

export * from "@/lib/taskFilters";

const DATA_FILE = path.join(process.cwd(), ".data", "tasks.json");

function dataFile(): string {
  return DATA_FILE;
}

export async function listTasks(): Promise<Task[]> {
  try {
    const raw = await fs.readFile(dataFile(), "utf8");
    return JSON.parse(raw) as Task[];
  } catch {
    return [];
  }
}

async function saveTasks(tasks: Task[]): Promise<void> {
  await fs.mkdir(path.dirname(dataFile()), { recursive: true });
  await fs.writeFile(dataFile(), JSON.stringify(tasks, null, 2));
}

export async function createTask(input: unknown): Promise<Task> {
  const { title, dueDate } = TaskInput.parse(input);
  const task: Task = {
    id: randomUUID(),
    title,
    done: false,
    createdAt: new Date().toISOString(),
    ...(dueDate !== undefined ? { dueDate } : {}),
  };
  await saveTasks([...(await listTasks()), task]);
  return task;
}

export async function updateTask(
  id: string,
  input: unknown,
): Promise<Task | null> {
  const patch = TaskPatch.parse(input);
  const tasks = await listTasks();
  const index = tasks.findIndex((task) => task.id === id);
  const current = tasks[index];
  if (current === undefined) return null;
  const updated: Task = { ...current, ...patch };
  await saveTasks(tasks.map((task, i) => (i === index ? updated : task)));
  return updated;
}
