import { withAudit } from "@/lib/audit/with-audit";
import type { TenantUser } from "@/features/auth/server/session";
import { assertCan } from "@/lib/permissions/can";
import {
  organizationDetailsSchema,
  type OrganizationDetailsInput,
} from "../schema/organization";

export async function updateOrganization(
  user: TenantUser,
  raw: OrganizationDetailsInput,
  ip: string | null,
) {
  assertCan(user, "organization:update", {
    organizationId: user.organizationId,
  });
  const input = organizationDetailsSchema.parse(raw);

  return withAudit({ organizationId: user.organizationId, actorUserId: user.id, ip }, async (db) => {
    const before = await db.organization.findCurrent();
    const after = await db.organization.updateCurrent(input);
    return {
      result: after,
      action: "UPDATE",
      entityType: "Organization",
      entityId: user.organizationId,
      before,
      after,
    };
  });
}
