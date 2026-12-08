import styles from "./TaskCount.module.css";

export type TaskCountProps = {
  count: number;
};

export function TaskCount({ count }: TaskCountProps) {
  return (
    <span className={styles.badge} role="status">
      {count} {count === 1 ? "task" : "tasks"}
    </span>
  );
}
