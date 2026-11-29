import type { TenantUser } from "@/features/auth/server/session";
import { withAudit } from "@/lib/audit/with-audit";
import { removeOrgLogoFile, saveOrgLogo } from "@/lib/org-logo";
import { assertCan } from "@/lib/permissions/can";
import { parseTeamNames } from "@/lib/teams";
import {
  organizationDetailsSchema,
  type OrganizationDetailsInput,
} from "../schema/organization";
import { replaceTeams } from "./teams";

export async function updateOrganization(
  user: TenantUser,
  raw: OrganizationDetailsInput,
  ip: string | null,
  extras: { teamsRaw?: string; logo?: File | null } = {},
) {
  assertCan(user, "organization:update", {
    organizationId: user.organizationId,
  });
  const input = organizationDetailsSchema.parse(raw);
  const teamNames = parseTeamNames(extras.teamsRaw ?? "");
  let logoPath: string | undefined;
  if (extras.logo && extras.logo.size > 0) {
    logoPath = await saveOrgLogo(user.organizationId, extras.logo);
  }

  const result = await withAudit(
    { organizationId: user.organizationId, actorUserId: user.id, ip },
    async (db) => {
      const before = await db.organization.findCurrent();
      const updated = await db.organization.updateCurrent({
        ...input,
        ...(logoPath ? { logoPath } : {}),
      });
      await replaceTeams(db, teamNames);
      return {
        result: { updated, previousLogo: before?.logoPath ?? null },
        action: "UPDATE" as const,
        entityType: "Organization",
        entityId: user.organizationId,
        before,
        after: updated,
      };
    },
  );

  if (logoPath && result.previousLogo && result.previousLogo !== logoPath) {
    await removeOrgLogoFile(result.previousLogo);
  }
  return result.updated;
}
