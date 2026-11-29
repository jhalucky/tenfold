import { describe, expect, it } from "vitest";
import { formatHours, localDateKey } from "./time";

describe("localDateKey", () => {
  it("uses the org timezone, not UTC, for the attendance day", () => {
    const utc = new Date("2026-01-01T18:30:00.000Z");
    expect(localDateKey(utc, "UTC")).toBe("2026-01-01");
    expect(localDateKey(utc, "Asia/Kolkata")).toBe("2026-01-02");
  });
});

describe("formatHours", () => {
  it("formats complete pairs as hours and minutes", () => {
    expect(formatHours(8 * 60 * 60 * 1000 + 5 * 60 * 1000)).toBe("8h 05m");
  });
});
