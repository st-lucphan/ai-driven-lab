"use client";

import { useEffect, useId, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { tasksHref, type TaskStatus } from "@/lib/taskFilters";
import styles from "./SearchBox.module.css";

const DEBOUNCE_MS = 300;

export type SearchBoxProps = {
  defaultValue: string;
  status: TaskStatus;
};

export function SearchBox({ defaultValue, status }: SearchBoxProps) {
  const router = useRouter();
  const inputId = useId();
  const [value, setValue] = useState(defaultValue);
  const [applied, setApplied] = useState(defaultValue);

  useEffect(() => {
    const query = value.trim();
    if (query === applied) return;
    const timer = setTimeout(() => {
      setApplied(query);
      router.replace(tasksHref({ status, query }), { scroll: false });
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [value, applied, status, router]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = value.trim();
    if (query === applied) return;
    setApplied(query);
    router.replace(tasksHref({ status, query }), { scroll: false });
  }

  return (
    <form role="search" className={styles.form} onSubmit={handleSubmit}>
      <label htmlFor={inputId} className={styles.label}>
        Search tasks
      </label>
      <input
        id={inputId}
        type="search"
        className={styles.input}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="Filter by title…"
        maxLength={200}
        autoComplete="off"
      />
    </form>
  );
}
