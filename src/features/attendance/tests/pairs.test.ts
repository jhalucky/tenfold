import { describe, expect, it } from "vitest";
import {
  nextPunchType,
  pairPunches,
  workedMs,
} from "../server/pairs";

describe("pairPunches", () => {
  it("pairs an in with the following out", () => {
    const inAt = new Date("2026-01-02T03:30:00.000Z");
    const outAt = new Date("2026-01-02T12:30:00.000Z");
    const pairs = pairPunches([
      { type: "OUT", punchedAt: outAt },
      { type: "IN", punchedAt: inAt },
    ]);
    expect(pairs).toEqual([{ inAt, outAt }]);
    expect(workedMs(pairs)).toBe(9 * 60 * 60 * 1000);
  });

  it("keeps an open pair when still punched in", () => {
    const inAt = new Date("2026-01-02T03:30:00.000Z");
    const pairs = pairPunches([{ type: "IN", punchedAt: inAt }]);
    expect(pairs).toEqual([{ inAt, outAt: null }]);
    expect(nextPunchType([{ type: "IN", punchedAt: inAt }])).toBe("OUT");
  });

  it("starts the day with punch in", () => {
    expect(nextPunchType([])).toBe("IN");
  });
});
