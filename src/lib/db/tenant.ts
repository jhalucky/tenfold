import type { Prisma, PrismaClient } from "@prisma/client";

export type PrismaLike = PrismaClient | Prisma.TransactionClient;

export class TenantScopeError extends Error {
  constructor(message = "Refusing to run an unscoped or cross-tenant query") {
    super(message);
    this.name = "TenantScopeError";
  }
}

function asRecord(value: object | undefined): Record<string, unknown> {
  return { ...(value ?? {}) };
}

export function scopedWhere(organizationId: string, where?: object) {
  if (!organizationId) {
    throw new TenantScopeError("organizationId is required");
  }
  const rest = asRecord(where);
  if (
    typeof rest.organizationId === "string" &&
    rest.organizationId !== organizationId
  ) {
    throw new TenantScopeError("organization_id cannot be supplied by the caller");
  }
  delete rest.organizationId;
  return { AND: [{ organizationId }, rest] };
}

export function scopedCreateData<T extends object>(
  organizationId: string,
  data: T,
): T & { organizationId: string } {
  if (!organizationId) {
    throw new TenantScopeError("organizationId is required");
  }
  const rest = asRecord(data);
  if (
    typeof rest.organizationId === "string" &&
    rest.organizationId !== organizationId
  ) {
    throw new TenantScopeError("organization_id cannot be supplied by the caller");
  }
  return { ...data, organizationId };
}

export function getDb(organizationId: string, client: PrismaLike) {
  if (!organizationId) {
    throw new TenantScopeError("organizationId is required");
  }

  return {
    organizationId,
    organization: {
      findCurrent: () =>
        client.organization.findFirst({ where: { id: organizationId } }),
      updateCurrent: (data: Prisma.OrganizationUpdateInput) =>
        client.organization.update({
          where: { id: organizationId },
          data,
        }),
    },
    membership: {
      findMany: (args: Prisma.MembershipFindManyArgs = {}) =>
        client.membership.findMany({
          ...args,
          where: scopedWhere(organizationId, args.where),
        }),
      findFirst: (args: Prisma.MembershipFindFirstArgs = {}) =>
        client.membership.findFirst({
          ...args,
          where: scopedWhere(organizationId, args.where),
        }),
      create: (data: Omit<Prisma.MembershipUncheckedCreateInput, "organizationId">) =>
        client.membership.create({
          data: scopedCreateData(organizationId, data),
        }),
    },
    site: {
      findMany: (args: Prisma.SiteFindManyArgs = {}) =>
        client.site.findMany({
          ...args,
          where: scopedWhere(organizationId, args.where),
        }),
      findFirst: (args: Prisma.SiteFindFirstArgs = {}) =>
        client.site.findFirst({
          ...args,
          where: scopedWhere(organizationId, args.where),
        }),
      count: (args: Prisma.SiteCountArgs = {}) =>
        client.site.count({
          ...args,
          where: scopedWhere(organizationId, args.where),
        }),
      create: (data: Omit<Prisma.SiteUncheckedCreateInput, "organizationId">) =>
        client.site.create({
          data: scopedCreateData(organizationId, data),
        }),
      update: (id: string, data: Prisma.SiteUpdateInput) =>
        client.site.updateMany({
          where: scopedWhere(organizationId, { id }),
          data,
        }),
      delete: (id: string) =>
        client.site.deleteMany({
          where: scopedWhere(organizationId, { id }),
        }),
    },
    employee: {
      findMany: (args: Prisma.EmployeeFindManyArgs = {}) =>
        client.employee.findMany({
          ...args,
          where: scopedWhere(organizationId, args.where),
        }),
      findFirst: (args: Prisma.EmployeeFindFirstArgs = {}) =>
        client.employee.findFirst({
          ...args,
          where: scopedWhere(organizationId, args.where),
        }),
      count: (args: Prisma.EmployeeCountArgs = {}) =>
        client.employee.count({
          ...args,
          where: scopedWhere(organizationId, args.where),
        }),
      create: (data: Omit<Prisma.EmployeeUncheckedCreateInput, "organizationId">) =>
        client.employee.create({
          data: scopedCreateData(organizationId, data),
        }),
      update: (
        id: string,
        data: Omit<Prisma.EmployeeUncheckedUpdateManyInput, "organizationId">,
      ) =>
        client.employee.updateMany({
          where: scopedWhere(organizationId, { id }),
          data,
        }),
      updateMany: (
        where: object,
        data: Omit<Prisma.EmployeeUncheckedUpdateManyInput, "organizationId">,
      ) =>
        client.employee.updateMany({
          where: scopedWhere(organizationId, where),
          data,
        }),
    },
    team: {
      findMany: (args: Prisma.TeamFindManyArgs = {}) =>
        client.team.findMany({
          ...args,
          where: scopedWhere(organizationId, args.where),
        }),
      findFirst: (args: Prisma.TeamFindFirstArgs = {}) =>
        client.team.findFirst({
          ...args,
          where: scopedWhere(organizationId, args.where),
        }),
      create: (data: Omit<Prisma.TeamUncheckedCreateInput, "organizationId">) =>
        client.team.create({
          data: scopedCreateData(organizationId, data),
        }),
      delete: (id: string) =>
        client.team.deleteMany({
          where: scopedWhere(organizationId, { id }),
        }),
    },
    assignment: {
      findMany: (args: Prisma.EmployeeAssignmentFindManyArgs = {}) =>
        client.employeeAssignment.findMany({
          ...args,
          where: scopedWhere(organizationId, args.where),
        }),
      findFirst: (args: Prisma.EmployeeAssignmentFindFirstArgs = {}) =>
        client.employeeAssignment.findFirst({
          ...args,
          where: scopedWhere(organizationId, args.where),
        }),
      create: (
        data: Omit<Prisma.EmployeeAssignmentUncheckedCreateInput, "organizationId">,
      ) =>
        client.employeeAssignment.create({
          data: scopedCreateData(organizationId, data),
        }),
      update: (id: string, data: Prisma.EmployeeAssignmentUpdateInput) =>
        client.employeeAssignment.updateMany({
          where: scopedWhere(organizationId, { id }),
          data,
        }),
    },
    punch: {
      findMany: (args: Prisma.AttendancePunchFindManyArgs = {}) =>
        client.attendancePunch.findMany({
          ...args,
          where: scopedWhere(organizationId, args.where),
        }),
      findFirst: (args: Prisma.AttendancePunchFindFirstArgs = {}) =>
        client.attendancePunch.findFirst({
          ...args,
          where: scopedWhere(organizationId, args.where),
        }),
      create: (
        data: Omit<Prisma.AttendancePunchUncheckedCreateInput, "organizationId">,
      ) =>
        client.attendancePunch.create({
          data: scopedCreateData(organizationId, data),
        }),
    },
    holiday: {
      findMany: (args: Prisma.HolidayFindManyArgs = {}) =>
        client.holiday.findMany({
          ...args,
          where: scopedWhere(organizationId, args.where),
        }),
      findFirst: (args: Prisma.HolidayFindFirstArgs = {}) =>
        client.holiday.findFirst({
          ...args,
          where: scopedWhere(organizationId, args.where),
        }),
      create: (data: Omit<Prisma.HolidayUncheckedCreateInput, "organizationId">) =>
        client.holiday.create({
          data: scopedCreateData(organizationId, data),
        }),
      delete: (id: string) =>
        client.holiday.deleteMany({
          where: scopedWhere(organizationId, { id }),
        }),
    },
    invite: {
      findMany: (args: Prisma.InviteFindManyArgs = {}) =>
        client.invite.findMany({
          ...args,
          where: scopedWhere(organizationId, args.where),
        }),
      findFirst: (args: Prisma.InviteFindFirstArgs = {}) =>
        client.invite.findFirst({
          ...args,
          where: scopedWhere(organizationId, args.where),
        }),
      create: (data: Omit<Prisma.InviteUncheckedCreateInput, "organizationId">) =>
        client.invite.create({
          data: scopedCreateData(organizationId, data),
        }),
      update: (
        id: string,
        data: Omit<Prisma.InviteUncheckedUpdateManyInput, "organizationId">,
      ) =>
        client.invite.updateMany({
          where: scopedWhere(organizationId, { id }),
          data,
        }),
      deleteMany: (where: object) =>
        client.invite.deleteMany({
          where: scopedWhere(organizationId, where),
        }),
    },
    salaryStructure: {
      findMany: (args: Prisma.SalaryStructureFindManyArgs = {}) =>
        client.salaryStructure.findMany({
          ...args,
          where: scopedWhere(organizationId, args.where),
        }),
      findFirst: (args: Prisma.SalaryStructureFindFirstArgs = {}) =>
        client.salaryStructure.findFirst({
          ...args,
          where: scopedWhere(organizationId, args.where),
        }),
      create: (
        data: Omit<Prisma.SalaryStructureUncheckedCreateInput, "organizationId">,
      ) =>
        client.salaryStructure.create({
          data: scopedCreateData(organizationId, data),
        }),
      update: (
        id: string,
        data: Omit<Prisma.SalaryStructureUncheckedUpdateManyInput, "organizationId">,
      ) =>
        client.salaryStructure.updateMany({
          where: scopedWhere(organizationId, { id }),
          data,
        }),
    },
    salaryComponent: {
      create: (
        data: Omit<Prisma.SalaryComponentUncheckedCreateInput, "organizationId">,
      ) =>
        client.salaryComponent.create({
          data: scopedCreateData(organizationId, data),
        }),
    },
    shift: {
      findMany: (args: Prisma.ShiftFindManyArgs = {}) =>
        client.shift.findMany({
          ...args,
          where: scopedWhere(organizationId, args.where),
        }),
      findFirst: (args: Prisma.ShiftFindFirstArgs = {}) =>
        client.shift.findFirst({
          ...args,
          where: scopedWhere(organizationId, args.where),
        }),
      count: (args: Prisma.ShiftCountArgs = {}) =>
        client.shift.count({
          ...args,
          where: scopedWhere(organizationId, args.where),
        }),
      create: (data: Omit<Prisma.ShiftUncheckedCreateInput, "organizationId">) =>
        client.shift.create({
          data: scopedCreateData(organizationId, data),
        }),
      update: (
        id: string,
        data: Omit<Prisma.ShiftUncheckedUpdateManyInput, "organizationId">,
      ) =>
        client.shift.updateMany({
          where: scopedWhere(organizationId, { id }),
          data,
        }),
      delete: (id: string) =>
        client.shift.deleteMany({
          where: scopedWhere(organizationId, { id }),
        }),
    },
    shiftAssignment: {
      findMany: (args: Prisma.ShiftAssignmentFindManyArgs = {}) =>
        client.shiftAssignment.findMany({
          ...args,
          where: scopedWhere(organizationId, args.where),
        }),
      findFirst: (args: Prisma.ShiftAssignmentFindFirstArgs = {}) =>
        client.shiftAssignment.findFirst({
          ...args,
          where: scopedWhere(organizationId, args.where),
        }),
      create: (
        data: Omit<Prisma.ShiftAssignmentUncheckedCreateInput, "organizationId">,
      ) =>
        client.shiftAssignment.create({
          data: scopedCreateData(organizationId, data),
        }),
      update: (
        id: string,
        data: Omit<Prisma.ShiftAssignmentUncheckedUpdateManyInput, "organizationId">,
      ) =>
        client.shiftAssignment.updateMany({
          where: scopedWhere(organizationId, { id }),
          data,
        }),
    },
    auditLog: {
      findMany: (args: Prisma.AuditLogFindManyArgs = {}) =>
        client.auditLog.findMany({
          ...args,
          where: scopedWhere(organizationId, args.where),
        }),
      create: (data: Omit<Prisma.AuditLogUncheckedCreateInput, "organizationId">) =>
        client.auditLog.create({
          data: scopedCreateData(organizationId, data),
        }),
    },
  };
}

export type TenantDb = ReturnType<typeof getDb>;
