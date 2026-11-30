import type { MembershipRole } from "@/lib/permissions/can";

export const loginPortals = ["organization", "employee"] as const;
export type LoginPortal = (typeof loginPortals)[number];

const ORGANIZATION_ROLES = new Set<MembershipRole>([
  "OWNER",
  "HR_ADMIN",
  "FINANCE",
]);

export function portalForRole(role: MembershipRole): LoginPortal {
  return ORGANIZATION_ROLES.has(role) ? "organization" : "employee";
}

export function roleAllowedOnPortal(
  role: MembershipRole,
  portal: LoginPortal,
): boolean {
  return portalForRole(role) === portal;
}
