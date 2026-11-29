import { describe, expect, it } from "vitest";
import { organizationDetailsSchema } from "./organization";

describe("organizationDetailsSchema", () => {
  it("accepts Asia/Kolkata as the India timezone", () => {
    const parsed = organizationDetailsSchema.safeParse({
      name: "Surge Labs",
      countryCode: "IN",
      currency: "INR",
      timezone: "Asia/Kolkata",
      locale: "en",
    });
    expect(parsed.success).toBe(true);
  });
});
