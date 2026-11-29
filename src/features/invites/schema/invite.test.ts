import { describe, expect, it } from "vitest";
import { assignableInviteRoles, sendInviteSchema } from "./invite";

describe("assignableInviteRoles", () => {
  it("never lets anyone invite an OWNER", () => {
    expect(assignableInviteRoles("OWNER")).not.toContain("OWNER");
    expect(assignableInviteRoles("HR_ADMIN")).not.toContain("OWNER");
  });

  it("lets supervisors and finance invite workers only", () => {
    expect(assignableInviteRoles("SUPERVISOR")).toEqual(["WORKER"]);
    expect(assignableInviteRoles("FINANCE")).toEqual(["WORKER"]);
  });

  it("does not let workers invite", () => {
    expect(assignableInviteRoles("WORKER")).toEqual([]);
  });
});

describe("sendInviteSchema", () => {
  it("lets HR invite with only email and site, no roster profile yet", () => {
    const parsed = sendInviteSchema.parse({
      email: "new@surge.example",
      siteId: "site-1",
      role: "WORKER",
      locale: "en",
    });
    expect(parsed.employeeId).toBeUndefined();
    expect(parsed.designation).toBe("Team member");
  });

  it("rejects an invite that has neither an employee nor a site", () => {
    const parsed = sendInviteSchema.safeParse({
      email: "new@surge.example",
      role: "WORKER",
    });
    expect(parsed.success).toBe(false);
  });
});
