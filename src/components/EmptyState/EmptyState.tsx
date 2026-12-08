import type { ReactNode } from "react";
import styles from "./EmptyState.module.css";

export type EmptyStateProps = {
  message: string;
  hint?: ReactNode;
};

export function EmptyState({ message, hint }: EmptyStateProps) {
  return (
    <section className={styles.root}>
      <h2 className={styles.message}>{message}</h2>
      {hint ? <p className={styles.hint}>{hint}</p> : null}
    </section>
  );
}
