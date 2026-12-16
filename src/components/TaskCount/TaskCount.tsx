import styles from "./TaskCount.module.css";

export type TaskCountProps = {
  count: number;
  total?: number;
};

export function TaskCount({ count, total = count }: TaskCountProps) {
  const noun = total === 1 ? "task" : "tasks";
  return (
    <span className={styles.badge} role="status">
      {count === total ? `${count} ${noun}` : `${count} of ${total} ${noun}`}
    </span>
  );
}
