import { describe, expect, it } from "vitest";
import { can } from "./can";

const orgA = { organizationId: "org-a", role: "OWNER" as const };
const orgBResource = { organizationId: "org-b" };

describe("can", () => {
  it("never grants access to another tenant's resource", () => {
    expect(can(orgA, "employee:read", orgBResource)).toBe(false);
    expect(can(orgA, "site:delete", orgBResource)).toBe(false);
  });

  it("lets OWNER manage people and sites in their org", () => {
    expect(can(orgA, "employee:create", { organizationId: "org-a" })).toBe(
      true,
    );
    expect(can(orgA, "site:delete", { organizationId: "org-a" })).toBe(true);
  });

  it("lets FINANCE read payroll-adjacent data but not write employees", () => {
    const finance = { organizationId: "org-a", role: "FINANCE" as const };
    expect(can(finance, "employee:read")).toBe(true);
    expect(can(finance, "employee:create")).toBe(false);
    expect(can(finance, "audit:read")).toBe(true);
    expect(can(finance, "salary:manage")).toBe(true);
  });

  it("lets SUPERVISOR read but not mutate employees", () => {
    const supervisor = {
      organizationId: "org-a",
      role: "SUPERVISOR" as const,
    };
    expect(can(supervisor, "employee:read")).toBe(true);
    expect(can(supervisor, "employee:update")).toBe(false);
    expect(can(supervisor, "site:create")).toBe(false);
  });

  it("lets WORKER punch, see the org directory, and not mutate people", () => {
    const worker = { organizationId: "org-a", role: "WORKER" as const };
    expect(can(worker, "organization:read")).toBe(true);
    expect(can(worker, "attendance:punch")).toBe(true);
    expect(can(worker, "payslip:read")).toBe(true);
    expect(can(worker, "employee:read")).toBe(true);
    expect(can(worker, "employee:update")).toBe(false);
    expect(can(worker, "site:read")).toBe(false);
    expect(can(worker, "attendance:read_team")).toBe(true);
    expect(can(worker, "holiday:read")).toBe(true);
    expect(can(worker, "holiday:manage")).toBe(false);
    expect(can(worker, "invite:create")).toBe(false);
    expect(can(worker, "salary:manage")).toBe(false);
    expect(can(worker, "shift:manage")).toBe(false);
    expect(can(worker, "shift:read")).toBe(false);
  });

  it("lets HR and supervisors invite, not workers", () => {
    const hr = { organizationId: "org-a", role: "HR_ADMIN" as const };
    const supervisor = { organizationId: "org-a", role: "SUPERVISOR" as const };
    expect(can(hr, "invite:create")).toBe(true);
    expect(can(supervisor, "invite:create")).toBe(true);
    expect(can(orgA, "invite:create", orgBResource)).toBe(false);
  });
});
