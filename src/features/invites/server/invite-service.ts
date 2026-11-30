import { randomBytes } from "node:crypto";
import { Prisma } from "@prisma/client";
import type { TenantUser } from "@/features/auth/server/session";
import type { MembershipRole } from "@/lib/permissions/can";
import { withAudit } from "@/lib/audit/with-audit";
import { parseDateOnly } from "@/lib/dates";
import { getTenantDb, prisma } from "@/lib/db";
import { hashPassword } from "@/lib/password";
import { assertCan } from "@/lib/permissions/can";
import { localDateKey } from "@/lib/time";
import {
  buildInviteUrl,
  createInviteToken,
  hashInviteToken,
  inviteExpiresAt,
  isInviteExpired,
} from "@/lib/token";
import {
  PENDING_PROFILE_NAME,
  PENDING_PROFILE_PHONE,
  acceptInviteSchema,
  assignableInviteRoles,
  sendInviteSchema,
  type AcceptInviteInput,
  type SendInviteInput,
} from "../schema/invite";

export class InviteError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InviteError";
  }
}

function publicInvite<T extends { tokenHash?: string }>(invite: T) {
  const rest = { ...invite };
  delete rest.tokenHash;
  return rest;
}

export async function sendInvite(
  user: TenantUser,
  raw: SendInviteInput,
  ip: string | null,
) {
  assertCan(user, "invite:create", { organizationId: user.organizationId });
  const input = sendInviteSchema.parse(raw);
  const allowed = assignableInviteRoles(user.role);
  if (!allowed.includes(input.role)) {
    throw new InviteError("You cannot assign that role");
  }

  const db = getTenantDb(user.organizationId);
  const email = input.email.toLowerCase();
  const existingUser = await prisma.user.findUnique({
    where: { email },
    include: { memberships: true },
  });
  if (existingUser) {
    const inThisOrg = existingUser.memberships.some(
      (membership) => membership.organizationId === user.organizationId,
    );
    if (inThisOrg) {
      throw new InviteError("This email already belongs to someone in this organization");
    }
    throw new InviteError(
      "This email already has a Tenfold login in another organization",
    );
  }

  let employee = input.employeeId
    ? await db.employee.findFirst({
        where: { id: input.employeeId, deletedAt: null },
      })
    : await db.employee.findFirst({
        where: { email, deletedAt: null },
      });
  if (input.employeeId && !employee) {
    throw new InviteError("Employee not found");
  }
  if (employee?.userId) {
    throw new InviteError("This person already has a login");
  }

  const token = createInviteToken();
  const expiresAt = inviteExpiresAt();
  const organization = await db.organization.findCurrent();
  if (!organization) {
    throw new InviteError("Organization not found");
  }

  const invite = await withAudit(
    { organizationId: user.organizationId, actorUserId: user.id, ip },
    async (tx) => {
      if (!employee) {
        if (!input.siteId) {
          throw new InviteError("Choose a site");
        }
        const site = await tx.site.findFirst({ where: { id: input.siteId } });
        if (!site) {
          throw new InviteError("Site not found");
        }
        const today = parseDateOnly(
          localDateKey(new Date(), organization.timezone),
        );
        try {
          employee = await tx.employee.create({
            employeeCode: `I-${randomBytes(3).toString("hex").toUpperCase()}`,
            fullName: PENDING_PROFILE_NAME,
            phone: PENDING_PROFILE_PHONE,
            email,
            joinDate: today,
            status: "ACTIVE",
          });
        } catch (error) {
          if (
            error instanceof Prisma.PrismaClientKnownRequestError &&
            error.code === "P2002"
          ) {
            throw new InviteError("Could not create invite. Try again.");
          }
          throw error;
        }
        await tx.assignment.create({
          employeeId: employee.id,
          siteId: site.id,
          designation: input.designation,
          effectiveFrom: today,
        });
      }
      if (!employee) {
        throw new InviteError("Employee not found");
      }
      await tx.invite.deleteMany({
        employeeId: employee.id,
        acceptedAt: null,
      });
      if (employee.email !== email) {
        await tx.employee.update(employee.id, { email });
      }
      const after = await tx.invite.create({
        employeeId: employee.id,
        email,
        tokenHash: hashInviteToken(token),
        role: input.role,
        invitedByUserId: user.id,
        expiresAt,
      });
      return {
        result: after,
        action: "CREATE" as const,
        entityType: "Invite",
        entityId: after.id,
        before: null,
        after: publicInvite(after),
      };
    },
  );

  return {
    inviteId: invite.id,
    email,
    expiresAt,
    url: buildInviteUrl(token, input.locale),
  };
}

export async function getPendingInvite(user: TenantUser, employeeId: string) {
  assertCan(user, "invite:create", { organizationId: user.organizationId });
  const db = getTenantDb(user.organizationId);
  return db.invite.findFirst({
    where: {
      employeeId,
      acceptedAt: null,
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function getInvitePreview(token: string) {
  const invite = await prisma.invite.findUnique({
    where: { tokenHash: hashInviteToken(token) },
    include: {
      organization: { select: { id: true, name: true } },
      employee: {
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true,
          userId: true,
          deletedAt: true,
        },
      },
    },
  });
  if (!invite || invite.employee.deletedAt) {
    return { status: "invalid" as const };
  }
  if (invite.acceptedAt) {
    return { status: "accepted" as const };
  }
  if (isInviteExpired(invite.expiresAt)) {
    return { status: "expired" as const };
  }
  if (invite.employee.userId) {
    return { status: "accepted" as const };
  }
  return {
    status: "pending" as const,
    organizationName: invite.organization.name,
    employeeName:
      invite.employee.fullName === PENDING_PROFILE_NAME
        ? ""
        : invite.employee.fullName,
    email: invite.email,
    phone:
      invite.employee.phone === PENDING_PROFILE_PHONE
        ? ""
        : invite.employee.phone,
    role: invite.role,
  };
}

export async function acceptInvite(
  raw: AcceptInviteInput,
  ip: string | null,
): Promise<{ email: string; password: string; role: MembershipRole }> {
  const input = acceptInviteSchema.parse(raw);
  const tokenHash = hashInviteToken(input.token);
  const invite = await prisma.invite.findUnique({
    where: { tokenHash },
  });
  if (!invite || invite.acceptedAt || isInviteExpired(invite.expiresAt)) {
    throw new InviteError("This invite is invalid or has expired");
  }

  const email = invite.email.toLowerCase();
  const existingUser = await prisma.user.findUnique({
    where: { email },
    include: { memberships: true },
  });
  if (existingUser) {
    throw new InviteError(
      "This email already has a login. Ask HR to send a new invite to a different email.",
    );
  }

  const passwordHash = await hashPassword(input.password);

  await withAudit(
    {
      organizationId: invite.organizationId,
      actorUserId: invite.invitedByUserId,
      ip,
    },
    async (tx, raw) => {
      const employee = await tx.employee.findFirst({
        where: { id: invite.employeeId, deletedAt: null },
      });
      if (!employee || employee.userId) {
        throw new InviteError("This invite is invalid or has expired");
      }
      const createdUser = await raw.user.create({
        data: {
          email,
          name: input.name,
          passwordHash,
        },
      });
      await tx.membership.create({
        userId: createdUser.id,
        role: invite.role,
      });
      await tx.employee.update(employee.id, {
        userId: createdUser.id,
        email,
        fullName: input.name,
        phone: input.phone,
      });
      await tx.invite.update(invite.id, { acceptedAt: new Date() });
      return {
        result: createdUser.id,
        action: "UPDATE" as const,
        entityType: "Invite",
        entityId: invite.id,
        before: publicInvite(invite),
        after: { accepted: true, userId: createdUser.id },
      };
    },
  );

  return { email, password: input.password, role: invite.role };
}
