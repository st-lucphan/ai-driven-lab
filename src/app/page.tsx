import { AddTaskForm } from "@/components/AddTaskForm/AddTaskForm";
import { TaskList } from "@/components/TaskList/TaskList";
import { listTasks } from "@/lib/tasks";

export const dynamic = "force-dynamic";

export default async function Home() {
  const tasks = await listTasks();
  return (
    <main>
      <h1>Task Manager</h1>
      <AddTaskForm />
      <TaskList tasks={tasks} />
    </main>
  );
}
