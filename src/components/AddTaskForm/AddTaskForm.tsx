"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Toast } from "@/components/Toast/Toast";
import styles from "./AddTaskForm.module.css";

const TOAST_DURATION_MS = 3000;
const MAX_TITLE_LENGTH = 200;
const GENERIC_ERROR = "Could not add the task. Please try again.";

async function readErrorMessage(response: Response): Promise<string | null> {
  try {
    const body: unknown = await response.json();
    if (
      typeof body === "object" &&
      body !== null &&
      "error" in body &&
      typeof body.error === "string"
    ) {
      return body.error;
    }
  } catch {
    // Body was not JSON; fall through to the generic message.
  }
  return null;
}

export function AddTaskForm() {
  const router = useRouter();
  const inputId = useId();
  const errorId = useId();
  const counterId = useId();
  const dueId = useId();
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  function showToast(message: string) {
    clearTimeout(toastTimer.current);
    setToast(message);
    toastTimer.current = setTimeout(() => setToast(null), TOAST_DURATION_MS);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(dueDate === "" ? { title } : { title, dueDate }),
      });

      if (response.ok) {
        setTitle("");
        setDueDate("");
        showToast("Task created");
        router.refresh();
        return;
      }

      const message =
        response.status === 400 ? await readErrorMessage(response) : null;
      setError(message ?? GENERIC_ERROR);
    } catch {
      setError(GENERIC_ERROR);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <label className={styles.label} htmlFor={inputId}>
        Title
      </label>
      <div className={styles.row}>
        <input
          id={inputId}
          className={styles.input}
          name="title"
          placeholder="What needs to be done?"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={MAX_TITLE_LENGTH}
          autoComplete="off"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${counterId} ${errorId}` : counterId}
        />
        <button className={styles.button} type="submit" disabled={submitting}>
          {submitting ? "Saving…" : "Add task"}
        </button>
      </div>
      <p id={counterId} className={styles.counter}>
        {title.length}/{MAX_TITLE_LENGTH}
      </p>
      <label className={styles.label} htmlFor={dueId}>
        Due date (optional)
      </label>
      <input
        id={dueId}
        className={`${styles.input} ${styles.date}`}
        type="date"
        name="dueDate"
        value={dueDate}
        onChange={(event) => setDueDate(event.target.value)}
      />
      {error ? (
        <p id={errorId} className={styles.error} role="alert">
          {error}
        </p>
      ) : null}
      {toast ? <Toast message={toast} /> : null}
    </form>
  );
}
