import Link from "next/link";
import type { TaskStatus } from "@/lib/tasks";
import styles from "./StatusTabs.module.css";

export type StatusTabsProps = {
  active: TaskStatus;
};

const TABS: { status: TaskStatus; label: string; href: string }[] = [
  { status: "all", label: "All", href: "/" },
  { status: "open", label: "Open", href: "/?status=open" },
  { status: "done", label: "Done", href: "/?status=done" },
];

export function StatusTabs({ active }: StatusTabsProps) {
  return (
    <nav aria-label="Filter tasks" className={styles.nav}>
      {TABS.map((tab) => (
        <Link
          key={tab.status}
          href={tab.href}
          className={styles.tab}
          aria-current={tab.status === active ? "page" : undefined}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
