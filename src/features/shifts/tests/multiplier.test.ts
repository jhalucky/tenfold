import { describe, expect, it } from "vitest";
import { bpsToMultiplierInput, parseMultiplierToBps } from "../schema/shift";

describe("overtime multiplier bps", () => {
  it("stores multipliers as integer basis points", () => {
    expect(parseMultiplierToBps(undefined)).toBeNull();
    expect(parseMultiplierToBps("1.5")).toBe(15_000);
    expect(parseMultiplierToBps("2")).toBe(20_000);
    expect(bpsToMultiplierInput(15_000)).toBe("1.5");
    expect(bpsToMultiplierInput(20_000)).toBe("2");
  });
});
