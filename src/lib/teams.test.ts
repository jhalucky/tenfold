import { describe, expect, it } from "vitest";
import { parseTeamNames } from "./teams";

describe("parseTeamNames", () => {
  it("splits optional team names and de-duplicates", () => {
    expect(parseTeamNames("HR, Development, marketing, HR")).toEqual([
      "HR",
      "Development",
      "marketing",
    ]);
  });

  it("allows an empty value", () => {
    expect(parseTeamNames("  ")).toEqual([]);
  });
});
