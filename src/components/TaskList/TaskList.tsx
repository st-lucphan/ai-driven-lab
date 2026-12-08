import { TaskItem } from "@/components/TaskItem/TaskItem";
import type { Task } from "@/lib/tasks";

export type TaskListProps = {
  tasks: Task[];
};

export function TaskList({ tasks }: TaskListProps) {
  if (tasks.length === 0) {
    return <p>No tasks yet. POST to /api/tasks to add one.</p>;
  }

  return (
    <ul>
      {tasks.map((task) => (
        <TaskItem key={task.id} task={task} />
      ))}
    </ul>
  );
}
