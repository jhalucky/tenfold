import { describe, expect, it } from "vitest";
import {
  dayKind,
  lateMinutes,
  overtimeMinutes,
  pickEffective,
  scheduledWorkMinutes,
  spanMinutes,
} from "../server/rules";

const dayShift = {
  startMinutes: 9 * 60,
  endMinutes: 18 * 60,
  breakMinutes: 60,
  lateGraceMinutes: 10,
  overtimeMultiplierBps: 15_000,
  offDayCountsAsOvertime: true,
  weekOffWeekdays: [0],
};

describe("shift rules", () => {
  it("computes scheduled minutes including overnight spans", () => {
    expect(spanMinutes(9 * 60, 18 * 60)).toBe(9 * 60);
    expect(scheduledWorkMinutes(dayShift)).toBe(8 * 60);
    expect(spanMinutes(22 * 60, 6 * 60)).toBe(8 * 60);
  });

  it("treats holidays first, then week-offs", () => {
    expect(dayKind(1, "Republic Day", [0])).toBe("holiday");
    expect(dayKind(0, null, [0])).toBe("week_off");
    expect(dayKind(1, null, [0])).toBe("working");
  });

  it("applies late grace and overnight wrap", () => {
    expect(lateMinutes(dayShift, 9 * 60 + 5)).toBe(0);
    expect(lateMinutes(dayShift, 9 * 60 + 25)).toBe(15);
    expect(
      lateMinutes(
        { ...dayShift, startMinutes: 22 * 60, endMinutes: 6 * 60 },
        10,
      ),
    ).toBe(120);
  });

  it("counts extra worked minutes as overtime, and off-day punches when configured", () => {
    expect(overtimeMinutes(dayShift, "working", 8 * 60)).toBe(0);
    expect(overtimeMinutes(dayShift, "working", 10 * 60)).toBe(2 * 60);
    expect(overtimeMinutes(dayShift, "week_off", 4 * 60)).toBe(4 * 60);
    expect(
      overtimeMinutes(
        { ...dayShift, offDayCountsAsOvertime: false },
        "holiday",
        4 * 60,
      ),
    ).toBe(0);
  });

  it("picks the open effective-dated row", () => {
    const rows = [
      {
        id: "old",
        effectiveFrom: new Date("2026-01-01T00:00:00.000Z"),
        effectiveTo: new Date("2026-06-01T00:00:00.000Z"),
      },
      {
        id: "current",
        effectiveFrom: new Date("2026-06-01T00:00:00.000Z"),
        effectiveTo: null,
      },
    ];
    expect(pickEffective(rows, new Date("2026-03-01T00:00:00.000Z"))?.id).toBe(
      "old",
    );
    expect(pickEffective(rows, new Date("2026-06-01T00:00:00.000Z"))?.id).toBe(
      "current",
    );
  });
});
