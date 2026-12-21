// Pure task filtering and URL helpers: no Node APIs, safe to import from Client Components.
import { z } from "zod";

export type Task = {
  id: string;
  title: string;
  done: boolean;
  createdAt: string;
  dueDate?: string;
};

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

export const SearchQuery = z.string().trim().max(200).catch("");

export function parseQuery(value: unknown): string {
  return SearchQuery.parse(value);
}

export function searchTasks(tasks: Task[], query: string): Task[] {
  const needle = query.trim().toLowerCase();
  if (needle === "") return tasks;
  return tasks.filter((task) => task.title.toLowerCase().includes(needle));
}

export function tasksHref({
  status,
  query = "",
}: {
  status: TaskStatus;
  query?: string;
}): string {
  const params = new URLSearchParams();
  if (status !== "all") params.set("status", status);
  if (query !== "") params.set("q", query);
  const search = params.toString();
  return search === "" ? "/" : `/?${search}`;
}
