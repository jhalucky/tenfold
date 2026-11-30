import { describe, expect, it } from "vitest";
import { portalForRole, roleAllowedOnPortal } from "./portal";

describe("login portals", () => {
  it("sends owners, HR, and finance to organization login", () => {
    expect(portalForRole("OWNER")).toBe("organization");
    expect(portalForRole("HR_ADMIN")).toBe("organization");
    expect(portalForRole("FINANCE")).toBe("organization");
    expect(roleAllowedOnPortal("OWNER", "employee")).toBe(false);
  });

  it("sends supervisors and workers to employee login", () => {
    expect(portalForRole("SUPERVISOR")).toBe("employee");
    expect(portalForRole("WORKER")).toBe("employee");
    expect(roleAllowedOnPortal("WORKER", "organization")).toBe(false);
    expect(roleAllowedOnPortal("WORKER", "employee")).toBe(true);
  });
});
