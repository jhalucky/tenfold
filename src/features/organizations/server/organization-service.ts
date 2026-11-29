import type { TenantUser } from "@/features/auth/server/session";
import { getTenantDb } from "@/lib/db";
import { assertCan } from "@/lib/permissions/can";

export async function getOrganizationOverview(user: TenantUser) {
  assertCan(user, "organization:read", { organizationId: user.organizationId });
  const db = getTenantDb(user.organizationId);
  const organization = await db.organization.findCurrent();
  if (!organization) {
    throw new Error("Organization not found");
  }
  const [teams, sites, employeeCount] = await Promise.all([
    db.team.findMany({ orderBy: { name: "asc" } }),
    db.site.findMany({ orderBy: { name: "asc" } }),
    db.employee.count({ where: { deletedAt: null } }),
  ]);
  return { organization, teams, sites, employeeCount };
}

export async function listTeams(user: TenantUser) {
  assertCan(user, "organization:read", { organizationId: user.organizationId });
  const db = getTenantDb(user.organizationId);
  return db.team.findMany({ orderBy: { name: "asc" } });
}
