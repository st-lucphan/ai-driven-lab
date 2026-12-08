import { EmptyState } from "@/components/EmptyState/EmptyState";
import { TaskItem } from "@/components/TaskItem/TaskItem";
import type { Task } from "@/lib/tasks";

export type TaskListProps = {
  tasks: Task[];
};

export function TaskList({ tasks }: TaskListProps) {
  if (tasks.length === 0) {
    return (
      <EmptyState message="No tasks yet" hint="Use the form above to add your first task." />
    );
  }

  return (
    <ul>
      {tasks.map((task) => (
        <TaskItem key={task.id} task={task} />
      ))}
    </ul>
  );
}
