"use client";

import { useId, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import styles from "./AddTaskForm.module.css";

const GENERIC_ERROR = "Could not add the task. Please try again.";

async function readErrorMessage(response: Response): Promise<string | null> {
  try {
    const body: unknown = await response.json();
    if (typeof body === "object" && body !== null && "error" in body && typeof body.error === "string") {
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
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title }),
      });

      if (response.ok) {
        setTitle("");
        router.refresh();
        return;
      }

      const message = response.status === 400 ? await readErrorMessage(response) : null;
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
          maxLength={200}
          autoComplete="off"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
        />
        <button className={styles.button} type="submit" disabled={submitting}>
          {submitting ? "Saving…" : "Add task"}
        </button>
      </div>
      {error ? (
        <p id={errorId} className={styles.error} role="alert">
          {error}
        </p>
      ) : null}
    </form>
  );
}
