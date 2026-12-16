import { randomUUID } from "crypto";
import { promises as fs } from "fs";
import path from "path";
import { z } from "zod";

export const TaskInput = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
});

export type Task = { id: string; title: string; done: boolean; createdAt: string };

export const TaskStatus = z.enum(["all", "open", "done"]).catch("all");

export type TaskStatus = z.infer<typeof TaskStatus>;

export function parseStatus(value: unknown): TaskStatus {
  return TaskStatus.parse(value);
}

export function filterTasks(tasks: Task[], status: TaskStatus): Task[] {
  if (status === "open") return tasks.filter((task) => !task.done);
  if (status === "done") return tasks.filter((task) => task.done);
  return tasks;
}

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
  const { title } = TaskInput.parse(input);
  const task: Task = {
    id: randomUUID(),
    title,
    done: false,
    createdAt: new Date().toISOString(),
  };
  await saveTasks([...(await listTasks()), task]);
  return task;
}
