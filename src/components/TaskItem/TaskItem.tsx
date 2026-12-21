"use client";

import { useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { formatDueDate, isOverdue } from "@/lib/dueDate";
import type { Task } from "@/lib/taskFilters";
import styles from "./TaskItem.module.css";

const UPDATE_ERROR = "Could not update the task. Please try again.";

export type TaskItemProps = {
  task: Task;
  today?: string;
};

export function TaskItem({ task, today }: TaskItemProps) {
  const router = useRouter();
  const [done, setDone] = useState(task.done);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const next = event.target.checked;
    setDone(next);
    setSaving(true);
    setError(null);

    try {
      const response = await fetch(`/api/tasks/${task.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ done: next }),
      });
      if (!response.ok) throw new Error(`PATCH failed with ${response.status}`);
      router.refresh();
    } catch {
      setDone(!next);
      setError(UPDATE_ERROR);
    } finally {
      setSaving(false);
    }
  }

  const overdue =
    today !== undefined && isOverdue({ done, dueDate: task.dueDate }, today);

  return (
    <li className={styles.item}>
      <label className={styles.label}>
        <input
          className={styles.checkbox}
          type="checkbox"
          checked={done}
          disabled={saving}
          onChange={handleChange}
        />
        <span
          className={done ? `${styles.title} ${styles.done}` : styles.title}
        >
          {task.title}
        </span>
      </label>
      {task.dueDate ? (
        <p
          className={
            overdue ? `${styles.due} ${styles.dueOverdue}` : styles.due
          }
        >
          Due {formatDueDate(task.dueDate)}
          {overdue ? <span className={styles.badge}>Overdue</span> : null}
        </p>
      ) : null}
      {error ? (
        <p className={styles.error} role="alert">
          {error}
        </p>
      ) : null}
    </li>
  );
}
