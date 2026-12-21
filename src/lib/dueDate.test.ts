import { describe, expect, it } from "vitest";
import { DueDate, formatDueDate, isOverdue, todayISO } from "./dueDate";

describe("DueDate", () => {
  it("accepts a valid YYYY-MM-DD date", () => {
    expect(DueDate.parse("2026-12-25")).toBe("2026-12-25");
    expect(DueDate.parse("2028-02-29")).toBe("2028-02-29");
  });

  it("rejects malformed and impossible dates", () => {
    for (const value of [
      "25/12/2026",
      "2026-2-3",
      "2026-02-30",
      "2026-13-01",
      "2027-02-29",
      "",
      20261225,
    ]) {
      expect(DueDate.safeParse(value).success, String(value)).toBe(false);
    }
  });
});

describe("formatDueDate", () => {
  it("formats 2026-12-25 as 25 Dec", () => {
    expect(formatDueDate("2026-12-25")).toBe("25 Dec");
  });

  it("drops the leading zero of the day", () => {
    expect(formatDueDate("2026-01-05")).toBe("5 Jan");
  });
});

describe("isOverdue", () => {
  const today = "2026-12-21";

  it("is true for an open task due before today", () => {
    expect(isOverdue({ done: false, dueDate: "2026-12-20" }, today)).toBe(true);
  });

  it("is false when due today or later", () => {
    expect(isOverdue({ done: false, dueDate: "2026-12-21" }, today)).toBe(
      false,
    );
    expect(isOverdue({ done: false, dueDate: "2027-01-01" }, today)).toBe(
      false,
    );
  });

  it("is false without a due date", () => {
    expect(isOverdue({ done: false }, today)).toBe(false);
  });

  it("is false for a done task", () => {
    expect(isOverdue({ done: true, dueDate: "2026-12-20" }, today)).toBe(false);
  });
});

describe("todayISO", () => {
  it("formats the local date as YYYY-MM-DD", () => {
    expect(todayISO(new Date(2026, 0, 5, 23, 30))).toBe("2026-01-05");
  });
});
