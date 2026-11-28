import { Prisma } from "@prisma/client";
import type { TenantUser } from "@/features/auth/server/session";
import { withAudit } from "@/lib/audit/with-audit";
import { getTenantDb } from "@/lib/db";
import { assertCan } from "@/lib/permissions/can";
import { siteInputSchema, type SiteInput } from "../schema/site";

function toDecimal(value: number) {
  return new Prisma.Decimal(value.toFixed(6));
}

export async function listSites(user: TenantUser) {
  assertCan(user, "site:read", { organizationId: user.organizationId });
  const db = getTenantDb(user.organizationId);
  return db.site.findMany({ orderBy: { name: "asc" } });
}

export async function getSite(user: TenantUser, id: string) {
  assertCan(user, "site:read", { organizationId: user.organizationId });
  const db = getTenantDb(user.organizationId);
  return db.site.findFirst({ where: { id } });
}

export async function createSite(
  user: TenantUser,
  raw: SiteInput,
  ip: string | null,
) {
  assertCan(user, "site:create", { organizationId: user.organizationId });
  const input = siteInputSchema.parse(raw);

  return withAudit(
    { organizationId: user.organizationId, actorUserId: user.id, ip },
    async (db) => {
      const after = await db.site.create({
        name: input.name,
        address: input.address,
        lat: toDecimal(input.lat),
        lng: toDecimal(input.lng),
        geofenceRadiusM: input.geofenceRadiusM,
        timezone: input.timezone,
      });
      return {
        result: after,
        action: "CREATE",
        entityType: "Site",
        entityId: after.id,
        before: null,
        after,
      };
    },
  );
}

export async function updateSite(
  user: TenantUser,
  id: string,
  raw: SiteInput,
  ip: string | null,
) {
  assertCan(user, "site:update", { organizationId: user.organizationId });
  const input = siteInputSchema.parse(raw);

  return withAudit(
    { organizationId: user.organizationId, actorUserId: user.id, ip },
    async (db) => {
      const before = await db.site.findFirst({ where: { id } });
      if (!before) {
        throw new Error("Site not found");
      }
      await db.site.update(id, {
        name: input.name,
        address: input.address,
        lat: toDecimal(input.lat),
        lng: toDecimal(input.lng),
        geofenceRadiusM: input.geofenceRadiusM,
        timezone: input.timezone ?? null,
      });
      const after = await db.site.findFirst({ where: { id } });
      return {
        result: after,
        action: "UPDATE",
        entityType: "Site",
        entityId: id,
        before,
        after,
      };
    },
  );
}

export async function deleteSite(user: TenantUser, id: string, ip: string | null) {
  assertCan(user, "site:delete", { organizationId: user.organizationId });

  return withAudit(
    { organizationId: user.organizationId, actorUserId: user.id, ip },
    async (db) => {
      const before = await db.site.findFirst({ where: { id } });
      if (!before) {
        throw new Error("Site not found");
      }
      const assigned = await db.assignment.findFirst({
        where: { siteId: id, effectiveTo: null },
      });
      if (assigned) {
        throw new Error("Site still has active employee assignments");
      }
      await db.site.delete(id);
      return {
        result: null,
        action: "DELETE",
        entityType: "Site",
        entityId: id,
        before,
        after: null,
      };
    },
  );
}
