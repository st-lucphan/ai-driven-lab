import { AddTaskForm } from "@/components/AddTaskForm/AddTaskForm";
import { TaskCount } from "@/components/TaskCount/TaskCount";
import { TaskList } from "@/components/TaskList/TaskList";
import { ThemeToggle } from "@/components/ThemeToggle/ThemeToggle";
import { listTasks } from "@/lib/tasks";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

export default async function Home() {
  const tasks = await listTasks();
  return (
    <main className={styles.main}>
      <header className={styles.header}>
        <h1 className={styles.title}>Task Manager</h1>
        <TaskCount count={tasks.length} />
        <ThemeToggle />
      </header>
      <AddTaskForm />
      <TaskList tasks={tasks} />
    </main>
  );
}
