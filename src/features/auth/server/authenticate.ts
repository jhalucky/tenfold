import { prisma } from "@/lib/db/prisma";
import type { MembershipRole } from "@/lib/permissions/can";
import { verifyPassword } from "@/lib/password";
import { roleAllowedOnPortal, type LoginPortal } from "./portal";

export type AuthenticatedUser = {
  id: string;
  email: string;
  name: string;
  organizationId: string;
  role: MembershipRole;
};

export async function authenticateCredentials(
  email: string,
  password: string,
  portal: LoginPortal,
): Promise<
  | { ok: true; user: AuthenticatedUser }
  | { ok: false; reason: "invalid" | "wrong_portal" }
> {
  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase() },
    include: { memberships: true },
  });
  if (!user) {
    return { ok: false, reason: "invalid" };
  }
  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    return { ok: false, reason: "invalid" };
  }
  const membership = user.memberships[0];
  if (!membership) {
    return { ok: false, reason: "invalid" };
  }
  const role = membership.role as MembershipRole;
  if (!roleAllowedOnPortal(role, portal)) {
    return { ok: false, reason: "wrong_portal" };
  }
  return {
    ok: true,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      organizationId: membership.organizationId,
      role,
    },
  };
}
