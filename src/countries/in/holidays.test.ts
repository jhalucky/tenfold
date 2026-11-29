import { describe, expect, it } from "vitest";
import { suggestedFixedHolidays } from "./holidays";

describe("suggestedFixedHolidays", () => {
  it("lists only gazette-style fixed national dates, not festivals", () => {
    expect(suggestedFixedHolidays).toEqual([
      { month: 1, day: 26, nameEn: "Republic Day", nameHi: "गणतंत्र दिवस" },
      {
        month: 8,
        day: 15,
        nameEn: "Independence Day",
        nameHi: "स्वतंत्रता दिवस",
      },
      { month: 10, day: 2, nameEn: "Gandhi Jayanti", nameHi: "गाँधी जयंती" },
    ]);
  });
});
