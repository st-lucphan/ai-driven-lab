import type { Task } from "@/lib/tasks";

export type TaskItemProps = {
  task: Task;
};

export function TaskItem({ task }: TaskItemProps) {
  return <li>{task.title}</li>;
}
