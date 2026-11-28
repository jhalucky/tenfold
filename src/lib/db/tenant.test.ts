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
});
