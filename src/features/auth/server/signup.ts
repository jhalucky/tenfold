import { Prisma } from "@prisma/client";
import { redactAuditJson } from "@/lib/audit/with-audit";
import { prisma } from "@/lib/db/prisma";
import { saveOrgLogo } from "@/lib/org-logo";
import { hashPassword } from "@/lib/password";
import { parseTeamNames } from "@/lib/teams";
import { signUpSchema, type SignUpInput } from "../schema/auth";

export class EmailTakenError extends Error {
  constructor() {
    super("An account with this email already exists");
    this.name = "EmailTakenError";
  }
}

export async function signUp(
  raw: SignUpInput,
  ip: string | null,
  extras: { logo?: File | null } = {},
): Promise<{ userId: string; organizationId: string }> {
  const input = signUpSchema.parse(raw);
  const passwordHash = await hashPassword(input.password);
  const teamNames = parseTeamNames(input.teams ?? "");

  try {
    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: input.email.toLowerCase(),
          name: input.name,
          passwordHash,
        },
      });
      const organization = await tx.organization.create({
        data: { name: input.organizationName },
      });
      await tx.membership.create({
        data: {
          userId: user.id,
          organizationId: organization.id,
          role: "OWNER",
        },
      });
      if (teamNames.length > 0) {
        await tx.team.createMany({
          data: teamNames.map((name) => ({
            organizationId: organization.id,
            name,
          })),
        });
      }
      await tx.auditLog.create({
        data: {
          organizationId: organization.id,
          actorUserId: user.id,
          action: "CREATE",
          entityType: "Organization",
          entityId: organization.id,
          before: Prisma.JsonNull,
          after: redactAuditJson(organization) ?? Prisma.JsonNull,
          ip,
        },
      });
      return { userId: user.id, organizationId: organization.id };
    });

    if (extras.logo && extras.logo.size > 0) {
      const logoPath = await saveOrgLogo(created.organizationId, extras.logo);
      await prisma.organization.update({
        where: { id: created.organizationId },
        data: { logoPath },
      });
    }
    return created;
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new EmailTakenError();
    }
    throw error;
  }
}
