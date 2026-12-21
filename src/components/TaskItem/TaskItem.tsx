"use client";

import { useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { formatDueDate } from "@/lib/dueDate";
import type { Task } from "@/lib/taskFilters";
import styles from "./TaskItem.module.css";

const UPDATE_ERROR = "Could not update the task. Please try again.";

export type TaskItemProps = {
  task: Task;
};

export function TaskItem({ task }: TaskItemProps) {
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
        <span className={done ? `${styles.title} ${styles.done}` : styles.title}>{task.title}</span>
      </label>
      {task.dueDate ? <p className={styles.due}>Due {formatDueDate(task.dueDate)}</p> : null}
      {error ? (
        <p className={styles.error} role="alert">
          {error}
        </p>
      ) : null}
    </li>
  );
}
