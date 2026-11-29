import { describe, expect, it } from "vitest";
import { dateRangesOverlap, isValidIanaTimeZone } from "./dates";

describe("isValidIanaTimeZone", () => {
  it("accepts Asia/Kolkata even when ICU lists it as Asia/Calcutta", () => {
    expect(isValidIanaTimeZone("Asia/Kolkata")).toBe(true);
    expect(isValidIanaTimeZone("Asia/Calcutta")).toBe(true);
    expect(isValidIanaTimeZone("not-a-zone")).toBe(false);
  });
});

describe("dateRangesOverlap", () => {
  it("allows adjacent [from, to) ranges", () => {
    expect(
      dateRangesOverlap(
        new Date("2024-01-01T00:00:00.000Z"),
        new Date("2024-06-01T00:00:00.000Z"),
        new Date("2024-06-01T00:00:00.000Z"),
        null,
      ),
    ).toBe(false);
  });

  it("rejects overlapping open-ended ranges for one employee", () => {
    expect(
      dateRangesOverlap(
        new Date("2024-01-01T00:00:00.000Z"),
        null,
        new Date("2024-03-01T00:00:00.000Z"),
        null,
      ),
    ).toBe(true);
  });
});
