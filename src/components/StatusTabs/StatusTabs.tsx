import Link from "next/link";
import { tasksHref, type TaskStatus } from "@/lib/tasks";
import styles from "./StatusTabs.module.css";

export type StatusTabsProps = {
  active: TaskStatus;
  query?: string;
};

const TABS: { status: TaskStatus; label: string }[] = [
  { status: "all", label: "All" },
  { status: "open", label: "Open" },
  { status: "done", label: "Done" },
];

export function StatusTabs({ active, query = "" }: StatusTabsProps) {
  return (
    <nav aria-label="Filter tasks" className={styles.nav}>
      {TABS.map((tab) => (
        <Link
          key={tab.status}
          href={tasksHref({ status: tab.status, query })}
          className={styles.tab}
          aria-current={tab.status === active ? "page" : undefined}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
