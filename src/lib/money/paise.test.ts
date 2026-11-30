import { describe, expect, it } from "vitest";
import {
  applyBps,
  formatPaise,
  parseRupeesToPaise,
  paiseToRupeesInput,
  scalePaise,
} from "./paise";

describe("paise", () => {
  it("parses rupees without using floats", () => {
    expect(parseRupeesToPaise("25000")).toBe(2_500_000);
    expect(parseRupeesToPaise("25000.5")).toBe(2_500_050);
    expect(parseRupeesToPaise("1,200.50")).toBe(120_050);
  });

  it("scales monthly pay by hours and never pays overtime", () => {
    expect(scalePaise(100_000, 80, 160)).toBe(50_000);
    expect(scalePaise(100_000, 200, 160)).toBe(100_000);
    expect(scalePaise(100_000, 0, 160)).toBe(0);
    expect(scalePaise(100_000, 200, 160, { cap: false })).toBe(125_000);
    expect(applyBps(80_000, 15_000)).toBe(120_000);
  });

  it("formats INR", () => {
    expect(formatPaise(2_500_050, "INR", "en")).toContain("25,000.50");
    expect(paiseToRupeesInput(2_500_050)).toBe("25000.50");
  });
});
