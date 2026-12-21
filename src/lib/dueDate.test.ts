import { describe, expect, it } from "vitest";
import { DueDate, formatDueDate } from "./dueDate";

describe("DueDate", () => {
  it("accepts a valid YYYY-MM-DD date", () => {
    expect(DueDate.parse("2026-12-25")).toBe("2026-12-25");
    expect(DueDate.parse("2028-02-29")).toBe("2028-02-29");
  });

  it("rejects malformed and impossible dates", () => {
    for (const value of ["25/12/2026", "2026-2-3", "2026-02-30", "2026-13-01", "2027-02-29", "", 20261225]) {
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
