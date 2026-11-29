import { describe, expect, it } from "vitest";
import { nameInitials } from "./initials";

describe("nameInitials", () => {
  it("uses the first letter of the first and second names", () => {
    expect(nameInitials("Pradeep Jha")).toBe("PJ");
  });

  it("falls back to two letters of a single name", () => {
    expect(nameInitials("Pradeep")).toBe("PR");
  });
});
