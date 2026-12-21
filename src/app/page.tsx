import { AddTaskForm } from "@/components/AddTaskForm/AddTaskForm";
import { SearchBox } from "@/components/SearchBox/SearchBox";
import { StatusTabs } from "@/components/StatusTabs/StatusTabs";
import { TaskCount } from "@/components/TaskCount/TaskCount";
import { TaskList } from "@/components/TaskList/TaskList";
import { ThemeToggle } from "@/components/ThemeToggle/ThemeToggle";
import { todayISO } from "@/lib/dueDate";
import {
  filterTasks,
  listTasks,
  parseQuery,
  parseStatus,
  searchTasks,
} from "@/lib/tasks";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

type HomeProps = {
  searchParams: Promise<{ status?: string | string[]; q?: string | string[] }>;
};

export default async function Home({ searchParams }: HomeProps) {
  const params = await searchParams;
  const status = parseStatus(params.status);
  const query = parseQuery(params.q);
  const tasks = await listTasks();
  const visible = searchTasks(filterTasks(tasks, status), query);
  return (
    <main className={styles.main}>
      <header className={styles.header}>
        <h1 className={styles.title}>Task Manager</h1>
        <TaskCount count={visible.length} total={tasks.length} />
        <ThemeToggle />
      </header>
      <AddTaskForm />
      <SearchBox key={query} defaultValue={query} status={status} />
      <StatusTabs active={status} query={query} />
      <TaskList
        tasks={visible}
        status={status}
        query={query}
        today={todayISO()}
      />
    </main>
  );
}
