import type { TenantUser } from "@/features/auth/server/session";
import { getTenantDb } from "@/lib/db";
import { prisma } from "@/lib/db/prisma";
import { sendTransactionalEmail } from "@/lib/email/send";
import { hashPassword } from "@/lib/password";
import { assertCan } from "@/lib/permissions/can";
import {
  buildPasswordResetUrl,
  createInviteToken,
  hashInviteToken,
  isInviteExpired,
  passwordResetExpiresAt,
} from "@/lib/token";
import { portalForRole, type LoginPortal } from "./portal";

const ACK = { ok: true as const };

export async function requestPasswordReset(
  email: string,
  portal: LoginPortal,
  locale: string,
): Promise<{ ok: true }> {
  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase() },
    include: { memberships: true },
  });
  if (!user || !user.memberships[0]) {
    return ACK;
  }
  const role = user.memberships[0].role;
  if (portalForRole(role) !== portal) {
    return ACK;
  }

  const rawToken = createInviteToken();
  const tokenHash = hashInviteToken(rawToken);
  await prisma.$transaction([
    prisma.passwordResetToken.deleteMany({
      where: { userId: user.id, usedAt: null },
    }),
    prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt: passwordResetExpiresAt(),
      },
    }),
  ]);

  const url = buildPasswordResetUrl(rawToken, locale);
  await sendTransactionalEmail({
    to: user.email,
    subject: "Reset your Tenfold password",
    text: `Use this link within one hour to set a new password:\n\n${url}\n\nIf you did not ask for this, ignore the message.`,
  });
  return ACK;
}

export async function issuePasswordResetLink(
  actor: TenantUser,
  employeeId: string,
  locale: string,
): Promise<{ url: string }> {
  assertCan(actor, "invite:create", { organizationId: actor.organizationId });
  const db = getTenantDb(actor.organizationId);
  const employee = await db.employee.findFirst({
    where: { id: employeeId, deletedAt: null },
  });
  if (!employee?.userId) {
    throw new Error("This person does not have a login yet");
  }
  const membership = await prisma.membership.findFirst({
    where: {
      userId: employee.userId,
      organizationId: actor.organizationId,
    },
  });
  if (!membership) {
    throw new Error("This person does not have a login yet");
  }
  if (portalForRole(membership.role) !== "employee") {
    throw new Error("Organization accounts reset their own password from organization login");
  }

  const rawToken = createInviteToken();
  await prisma.$transaction([
    prisma.passwordResetToken.deleteMany({
      where: { userId: employee.userId, usedAt: null },
    }),
    prisma.passwordResetToken.create({
      data: {
        userId: employee.userId,
        tokenHash: hashInviteToken(rawToken),
        expiresAt: passwordResetExpiresAt(),
      },
    }),
  ]);
  return { url: buildPasswordResetUrl(rawToken, locale) };
}

export async function getPasswordResetPreview(token: string) {
  const row = await prisma.passwordResetToken.findUnique({
    where: { tokenHash: hashInviteToken(token) },
    include: { user: { include: { memberships: true } } },
  });
  if (!row || row.usedAt || isInviteExpired(row.expiresAt)) {
    return { status: "invalid" as const };
  }
  const role = row.user.memberships[0]?.role;
  return {
    status: "pending" as const,
    portal: role ? portalForRole(role) : "employee",
  };
}

export async function completePasswordReset(
  token: string,
  password: string,
): Promise<{ portal: LoginPortal }> {
  const tokenHash = hashInviteToken(token);
  const row = await prisma.passwordResetToken.findUnique({
    where: { tokenHash },
    include: { user: { include: { memberships: true } } },
  });
  if (!row || row.usedAt || isInviteExpired(row.expiresAt)) {
    throw new Error("This reset link is invalid or has expired");
  }
  const role = row.user.memberships[0]?.role;
  const portal = role ? portalForRole(role) : "employee";
  const passwordHash = await hashPassword(password);
  await prisma.$transaction([
    prisma.user.update({
      where: { id: row.userId },
      data: { passwordHash },
    }),
    prisma.passwordResetToken.update({
      where: { id: row.id },
      data: { usedAt: new Date() },
    }),
    prisma.passwordResetToken.deleteMany({
      where: { userId: row.userId, usedAt: null, id: { not: row.id } },
    }),
  ]);
  return { portal };
}
