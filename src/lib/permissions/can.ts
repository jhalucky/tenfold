export const membershipRoles = [
  "OWNER",
  "HR_ADMIN",
  "FINANCE",
  "SUPERVISOR",
  "WORKER",
] as const;

export type MembershipRole = (typeof membershipRoles)[number];

export const actions = [
  "organization:read",
  "organization:update",
  "site:read",
  "site:create",
  "site:update",
  "site:delete",
  "employee:read",
  "employee:create",
  "employee:update",
  "employee:delete",
  "assignment:read",
  "assignment:create",
  "assignment:update",
  "audit:read",
  "member:read",
  "member:create",
  "invite:create",
  "attendance:punch",
  "attendance:read",
  "attendance:read_team",
  "holiday:read",
  "holiday:manage",
  "payslip:read",
  "payslip:read_team",
  "salary:read",
  "salary:manage",
  "shift:read",
  "shift:manage",
] as const;

export type Action = (typeof actions)[number];

export type PolicyUser = {
  role: MembershipRole;
  organizationId: string;
};

export type PolicyResource = {
  organizationId: string;
};

const ALL = new Set<Action>(actions);

const HR_ADMIN = new Set<Action>([
  "organization:read",
  "organization:update",
  "site:read",
  "site:create",
  "site:update",
  "site:delete",
  "employee:read",
  "employee:create",
  "employee:update",
  "employee:delete",
  "assignment:read",
  "assignment:create",
  "assignment:update",
  "audit:read",
  "member:read",
  "invite:create",
  "attendance:punch",
  "attendance:read",
  "attendance:read_team",
  "holiday:read",
  "holiday:manage",
  "payslip:read",
  "payslip:read_team",
  "salary:read",
  "salary:manage",
  "shift:read",
  "shift:manage",
]);

const FINANCE = new Set<Action>([
  "organization:read",
  "site:read",
  "employee:read",
  "assignment:read",
  "audit:read",
  "invite:create",
  "attendance:read",
  "attendance:read_team",
  "holiday:read",
  "payslip:read",
  "payslip:read_team",
  "salary:read",
  "salary:manage",
  "shift:read",
]);

const SUPERVISOR = new Set<Action>([
  "organization:read",
  "site:read",
  "employee:read",
  "assignment:read",
  "invite:create",
  "attendance:punch",
  "attendance:read",
  "attendance:read_team",
  "holiday:read",
  "payslip:read",
  "shift:read",
]);

const WORKER = new Set<Action>([
  "organization:read",
  "employee:read",
  "attendance:punch",
  "attendance:read",
  "attendance:read_team",
  "holiday:read",
  "payslip:read",
]);

const ROLE_PERMISSIONS: Record<MembershipRole, Set<Action>> = {
  OWNER: ALL,
  HR_ADMIN,
  FINANCE,
  SUPERVISOR,
  WORKER,
};

export function can(
  user: PolicyUser,
  action: Action,
  resource?: PolicyResource,
): boolean {
  if (resource && resource.organizationId !== user.organizationId) {
    return false;
  }
  return ROLE_PERMISSIONS[user.role].has(action);
}

export function assertCan(
  user: PolicyUser,
  action: Action,
  resource?: PolicyResource,
): void {
  if (!can(user, action, resource)) {
    throw new PermissionError();
  }
}

export class PermissionError extends Error {
  constructor() {
    super("You do not have permission to do that");
    this.name = "PermissionError";
  }
}
