import { describe, expect, it, vi } from "vitest";
import { getDb, scopedCreateData, scopedWhere, TenantScopeError } from "./tenant";

describe("scopedWhere", () => {
  it("always ANDs the session organization_id", () => {
    expect(scopedWhere("org-a", { name: "HQ" })).toEqual({
      AND: [{ organizationId: "org-a" }, { name: "HQ" }],
    });
  });

  it("rejects a caller-supplied foreign organization_id", () => {
    expect(() => scopedWhere("org-a", { organizationId: "org-b" })).toThrow(
      TenantScopeError,
    );
  });

  it("rejects a missing organization_id", () => {
    expect(() => scopedWhere("")).toThrow(TenantScopeError);
  });
});

describe("scopedCreateData", () => {
  it("stamps organization_id from the session", () => {
    expect(scopedCreateData("org-a", { name: "HQ" })).toEqual({
      name: "HQ",
      organizationId: "org-a",
    });
  });

  it("rejects a write stamped with another tenant", () => {
    expect(() =>
      scopedCreateData("org-a", { name: "HQ", organizationId: "org-b" }),
    ).toThrow(TenantScopeError);
  });
});

describe("getDb", () => {
  it("forces organization_id on reads and writes", async () => {
    const site = {
      findMany: vi.fn().mockResolvedValue([]),
      create: vi.fn().mockResolvedValue({ id: "site-1" }),
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
    };
    const client = { site } as never;
    const db = getDb("org-a", client);

    await db.site.findMany({ where: { name: "HQ" } });
    await db.site.create({
      name: "HQ",
      address: "1 Main",
      lat: 0,
      lng: 0,
      geofenceRadiusM: 100,
    } as never);
    await db.site.update("site-1", { name: "Plant" });

    expect(site.findMany).toHaveBeenCalledWith({
      where: { AND: [{ organizationId: "org-a" }, { name: "HQ" }] },
    });
    expect(site.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ organizationId: "org-a", name: "HQ" }),
    });
    expect(site.updateMany).toHaveBeenCalledWith({
      where: { AND: [{ organizationId: "org-a" }, { id: "site-1" }] },
      data: { name: "Plant" },
    });
  });

  it("never lets tenant A write tenant B's row", async () => {
    const site = {
      updateMany: vi.fn().mockResolvedValue({ count: 0 }),
      create: vi.fn(),
    };
    const db = getDb("org-a", { site } as never);

    await db.site.update("site-owned-by-b", { name: "Stolen" });

    expect(site.updateMany).toHaveBeenCalledWith({
      where: {
        AND: [{ organizationId: "org-a" }, { id: "site-owned-by-b" }],
      },
      data: { name: "Stolen" },
    });
    expect(() =>
      db.site.create({ organizationId: "org-b", name: "Evil" } as never),
    ).toThrow(TenantScopeError);
  });

  it("stamps organization_id on invites", async () => {
    const invite = {
      findMany: vi.fn().mockResolvedValue([]),
      create: vi.fn().mockResolvedValue({ id: "inv-1" }),
      deleteMany: vi.fn().mockResolvedValue({ count: 1 }),
    };
    const db = getDb("org-a", { invite } as never);

    await db.invite.create({
      employeeId: "emp-1",
      email: "a@b.co",
      tokenHash: "abc",
      role: "WORKER",
      invitedByUserId: "user-1",
      expiresAt: new Date("2026-01-08T00:00:00.000Z"),
    });
    await db.invite.deleteMany({ employeeId: "emp-1", acceptedAt: null });

    expect(invite.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        organizationId: "org-a",
        employeeId: "emp-1",
      }),
    });
    expect(invite.deleteMany).toHaveBeenCalledWith({
      where: {
        AND: [
          { organizationId: "org-a" },
          { employeeId: "emp-1", acceptedAt: null },
        ],
      },
    });
  });

  it("stamps organization_id on punches and holidays", async () => {
    const attendancePunch = {
      findMany: vi.fn().mockResolvedValue([]),
      create: vi.fn().mockResolvedValue({ id: "punch-1" }),
    };
    const holiday = {
      findMany: vi.fn().mockResolvedValue([]),
      create: vi.fn().mockResolvedValue({ id: "hol-1" }),
      deleteMany: vi.fn().mockResolvedValue({ count: 1 }),
    };
    const db = getDb("org-a", { attendancePunch, holiday } as never);

    await db.punch.findMany({ where: { employeeId: "emp-1" } });
    await db.punch.create({
      employeeId: "emp-1",
      type: "IN",
      punchedAt: new Date("2026-01-02T03:30:00.000Z"),
      source: "WEB",
      ip: null,
    });
    await db.holiday.create({
      date: new Date("2026-01-26T00:00:00.000Z"),
      name: "Republic Day",
    });
    await db.holiday.delete("hol-1");

    expect(attendancePunch.findMany).toHaveBeenCalledWith({
      where: { AND: [{ organizationId: "org-a" }, { employeeId: "emp-1" }] },
    });
    expect(attendancePunch.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ organizationId: "org-a", type: "IN" }),
    });
    expect(holiday.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        organizationId: "org-a",
        name: "Republic Day",
      }),
    });
    expect(holiday.deleteMany).toHaveBeenCalledWith({
      where: { AND: [{ organizationId: "org-a" }, { id: "hol-1" }] },
    });
  });
});
