import { listTasks } from "@/lib/tasks";

export const dynamic = "force-dynamic";

export default async function Home() {
  const tasks = await listTasks();
  return (
    <main>
      <h1>Task Manager</h1>
      {tasks.length === 0 ? (
        <p>No tasks yet. POST to /api/tasks to add one.</p>
      ) : (
        <ul>
          {tasks.map((task) => (
            <li key={task.id}>{task.title}</li>
          ))}
        </ul>
      )}
    </main>
  );
}
