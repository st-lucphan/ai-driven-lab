import type { Task } from "@/lib/tasks";
import styles from "./TaskItem.module.css";

export type TaskItemProps = {
  task: Task;
};

export function TaskItem({ task }: TaskItemProps) {
  return <li className={styles.item}>{task.title}</li>;
}
