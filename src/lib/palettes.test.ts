import { describe, expect, it } from "vitest";
import { isPaletteId } from "./palettes";

describe("isPaletteId", () => {
  it("accepts the named palettes", () => {
    expect(isPaletteId("iron-man")).toBe(true);
    expect(isPaletteId("barbie")).toBe(true);
    expect(isPaletteId("blackwoman")).toBe(true);
  });

  it("rejects unknown values", () => {
    expect(isPaletteId("avengers")).toBe(false);
  });
});
