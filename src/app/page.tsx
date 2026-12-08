import { AddTaskForm } from "@/components/AddTaskForm/AddTaskForm";
import { TaskList } from "@/components/TaskList/TaskList";
import { listTasks } from "@/lib/tasks";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

export default async function Home() {
  const tasks = await listTasks();
  return (
    <main className={styles.main}>
      <h1 className={styles.title}>Task Manager</h1>
      <AddTaskForm />
      <TaskList tasks={tasks} />
    </main>
  );
}
