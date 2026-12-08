import type { ReactNode } from "react";

export type EmptyStateProps = {
  message: string;
  hint?: ReactNode;
};

export function EmptyState({ message, hint }: EmptyStateProps) {
  return (
    <section>
      <h2>{message}</h2>
      {hint ? <p>{hint}</p> : null}
    </section>
  );
}
