// Pure due-date helpers: no Node APIs, safe to import from Client Components.
import { z } from "zod";

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function parseParts(
  value: string,
): { year: number; month: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const [year, month, day] = [
    Number(match[1]),
    Number(match[2]),
    Number(match[3]),
  ];
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth) return null;
  return { year, month, day };
}

export const DueDate = z
  .string()
  .refine(
    (value) => parseParts(value) !== null,
    "Due date must be a valid YYYY-MM-DD date",
  );

// "2026-12-25" -> "25 Dec". String-based, so no timezone shift.
export function formatDueDate(value: string): string {
  const parts = parseParts(value);
  if (!parts) return value;
  return `${parts.day} ${MONTHS[parts.month - 1]}`;
}

// Local calendar date as YYYY-MM-DD.
export function todayISO(now: Date = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

// Open task with a due date strictly before `today`. ISO dates compare correctly as strings.
export function isOverdue(
  task: { done: boolean; dueDate?: string },
  today: string,
): boolean {
  return !task.done && task.dueDate !== undefined && task.dueDate < today;
}
