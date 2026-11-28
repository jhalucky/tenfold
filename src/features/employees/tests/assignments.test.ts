import { describe, expect, it } from "vitest";
import { hasOverlappingAssignment } from "../server/assignments";

describe("hasOverlappingAssignment", () => {
  it("blocks a second open assignment for the same employee", () => {
    expect(
      hasOverlappingAssignment(
        [
          {
            id: "a1",
            effectiveFrom: new Date("2024-01-01T00:00:00.000Z"),
            effectiveTo: null,
          },
        ],
        {
          effectiveFrom: new Date("2024-03-01T00:00:00.000Z"),
          effectiveTo: null,
        },
      ),
    ).toBe(true);
  });

  it("allows a successor that starts when the previous range ends", () => {
    expect(
      hasOverlappingAssignment(
        [
          {
            id: "a1",
            effectiveFrom: new Date("2024-01-01T00:00:00.000Z"),
            effectiveTo: new Date("2024-06-01T00:00:00.000Z"),
          },
        ],
        {
          effectiveFrom: new Date("2024-06-01T00:00:00.000Z"),
          effectiveTo: null,
        },
      ),
    ).toBe(false);
  });
});
