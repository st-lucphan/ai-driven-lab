import Link from "next/link";
import { EmptyState } from "@/components/EmptyState/EmptyState";
import { TaskItem } from "@/components/TaskItem/TaskItem";
import { tasksHref, type Task, type TaskStatus } from "@/lib/tasks";
import styles from "./TaskList.module.css";

export type TaskListProps = {
  tasks: Task[];
  status?: TaskStatus;
  query?: string;
  today?: string;
};

export function TaskList({
  tasks,
  status = "all",
  query = "",
  today,
}: TaskListProps) {
  if (tasks.length === 0) {
    if (query !== "") {
      return (
        <EmptyState
          message={`No tasks match "${query}"`}
          hint={<Link href={tasksHref({ status })}>Clear search</Link>}
        />
      );
    }
    if (status !== "all") {
      return (
        <EmptyState
          message={`No ${status} tasks`}
          hint={<Link href="/">Show all tasks</Link>}
        />
      );
    }
    return (
      <EmptyState
        message="No tasks yet"
        hint="Use the form above to add your first task."
      />
    );
  }

  return (
    <ul className={styles.list}>
      {tasks.map((task) => (
        <TaskItem key={task.id} task={task} today={today} />
      ))}
    </ul>
  );
}
