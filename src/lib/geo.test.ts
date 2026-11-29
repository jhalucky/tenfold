import { describe, expect, it } from "vitest";
import { parseCoord } from "./geo";

describe("parseCoord", () => {
  it("accepts a valid latitude and longitude", () => {
    expect(parseCoord("28.613895", -90, 90)).toBeCloseTo(28.613895);
    expect(parseCoord("77.209026", -180, 180)).toBeCloseTo(77.209026);
  });

  it("rejects empty and out-of-range values", () => {
    expect(parseCoord("", -90, 90)).toBeNull();
    expect(parseCoord("91", -90, 90)).toBeNull();
    expect(parseCoord("abc", -180, 180)).toBeNull();
  });
});
