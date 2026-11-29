import { describe, expect, it } from "vitest";
import { attendanceRate, monthAttendanceSlices } from "../server/stats";

describe("monthAttendanceSlices", () => {
  it("splits present, holiday, absent, and remaining days", () => {
    const slices = monthAttendanceSlices(
      [
        { date: "2026-11-01", holidayName: null, hasPunch: true },
        { date: "2026-11-02", holidayName: null, hasPunch: false },
        { date: "2026-11-03", holidayName: "Holiday", hasPunch: false },
        { date: "2026-11-04", holidayName: null, hasPunch: false },
      ],
      "2026-11-02",
    );
    expect(slices).toEqual({
      present: 1,
      holiday: 1,
      absent: 1,
      remaining: 1,
    });
    expect(attendanceRate(slices)).toBe(50);
  });
});
