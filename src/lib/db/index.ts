import { prisma } from "./prisma";
import { getDb } from "./tenant";

export { prisma } from "./prisma";
export { getDb, TenantScopeError, type TenantDb } from "./tenant";

export function getTenantDb(organizationId: string) {
  return getDb(organizationId, prisma);
}
