import { AddTaskForm } from "@/components/AddTaskForm/AddTaskForm";
import { StatusTabs } from "@/components/StatusTabs/StatusTabs";
import { TaskCount } from "@/components/TaskCount/TaskCount";
import { TaskList } from "@/components/TaskList/TaskList";
import { ThemeToggle } from "@/components/ThemeToggle/ThemeToggle";
import { filterTasks, listTasks, parseStatus } from "@/lib/tasks";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

type HomeProps = {
  searchParams: Promise<{ status?: string | string[] }>;
};

export default async function Home({ searchParams }: HomeProps) {
  const status = parseStatus((await searchParams).status);
  const tasks = await listTasks();
  const visible = filterTasks(tasks, status);
  return (
    <main className={styles.main}>
      <header className={styles.header}>
        <h1 className={styles.title}>Task Manager</h1>
        <TaskCount count={visible.length} total={tasks.length} />
        <ThemeToggle />
      </header>
      <AddTaskForm />
      <StatusTabs active={status} />
      <TaskList tasks={visible} status={status} />
    </main>
  );
}
