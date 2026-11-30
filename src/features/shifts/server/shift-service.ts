import { Prisma } from "@prisma/client";
import type { TenantUser } from "@/features/auth/server/session";
import { withAudit } from "@/lib/audit/with-audit";
import { parseDateOnly } from "@/lib/dates";
import { getTenantDb } from "@/lib/db";
import { assertCan, can, PermissionError } from "@/lib/permissions/can";
import { parseHhMm } from "@/lib/time";
import {
  parseMultiplierToBps,
  shiftAssignmentInputSchema,
  shiftInputSchema,
  type ShiftAssignmentInput,
  type ShiftInput,
} from "../schema/shift";
import { pickEffective } from "./rules";

function parsedShiftFields(input: ShiftInput) {
  const startMinutes = parseHhMm(input.startTime);
  const endMinutes = parseHhMm(input.endTime);
  const overtimeMultiplierBps = parseMultiplierToBps(input.overtimeMultiplier);
  const weekOffWeekdays = [...new Set(input.weekOffWeekdays)].sort((a, b) => a - b);
  const offDayCountsAsOvertime = Boolean(input.offDayCountsAsOvertime);
  return {
    name: input.name,
    startMinutes,
    endMinutes,
    breakMinutes: input.breakMinutes,
    lateGraceMinutes: input.lateGraceMinutes,
    overtimeMultiplierBps,
    offDayCountsAsOvertime,
    weekOffWeekdays,
  };
}

export async function listShifts(user: TenantUser) {
  assertCan(user, "shift:read", { organizationId: user.organizationId });
  const db = getTenantDb(user.organizationId);
  return db.shift.findMany({ orderBy: { name: "asc" } });
}

export async function getShift(user: TenantUser, id: string) {
  assertCan(user, "shift:read", { organizationId: user.organizationId });
  const db = getTenantDb(user.organizationId);
  return db.shift.findFirst({ where: { id } });
}

export async function createShift(
  user: TenantUser,
  raw: ShiftInput,
  ip: string | null,
) {
  assertCan(user, "shift:manage", { organizationId: user.organizationId });
  const fields = parsedShiftFields(shiftInputSchema.parse(raw));
  return withAudit(
    { organizationId: user.organizationId, actorUserId: user.id, ip },
    async (tx) => {
      try {
        const after = await tx.shift.create(fields);
        return {
          result: after,
          action: "CREATE" as const,
          entityType: "Shift",
          entityId: after.id,
          before: null,
          after,
        };
      } catch (error) {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === "P2002"
        ) {
          throw new Error("A shift with this name already exists");
        }
        throw error;
      }
    },
  );
}

export async function updateShift(
  user: TenantUser,
  id: string,
  raw: ShiftInput,
  ip: string | null,
) {
  assertCan(user, "shift:manage", { organizationId: user.organizationId });
  const fields = parsedShiftFields(shiftInputSchema.parse(raw));
  return withAudit(
    { organizationId: user.organizationId, actorUserId: user.id, ip },
    async (tx) => {
      const before = await tx.shift.findFirst({ where: { id } });
      if (!before) {
        throw new Error("Shift not found");
      }
      await tx.shift.update(id, fields);
      const after = await tx.shift.findFirst({ where: { id } });
      return {
        result: after,
        action: "UPDATE" as const,
        entityType: "Shift",
        entityId: id,
        before,
        after,
      };
    },
  );
}

export async function deleteShift(
  user: TenantUser,
  id: string,
  ip: string | null,
) {
  assertCan(user, "shift:manage", { organizationId: user.organizationId });
  return withAudit(
    { organizationId: user.organizationId, actorUserId: user.id, ip },
    async (tx) => {
      const assigned = await tx.shiftAssignment.findFirst({
        where: { shiftId: id },
      });
      if (assigned) {
        throw new Error("Unassign this shift from employees before deleting it");
      }
      const before = await tx.shift.findFirst({ where: { id } });
      if (!before) {
        throw new Error("Shift not found");
      }
      await tx.shift.delete(id);
      return {
        result: before,
        action: "DELETE" as const,
        entityType: "Shift",
        entityId: id,
        before,
        after: null,
      };
    },
  );
}

const assignmentInclude = { shift: true } as const;

export async function getCurrentShiftAssignment(
  user: TenantUser,
  employeeId: string,
  asOf: Date,
) {
  const db = getTenantDb(user.organizationId);
  const employee = await db.employee.findFirst({ where: { id: employeeId } });
  if (!employee) {
    return null;
  }
  const own = employee.userId === user.id;
  if (!own && !can(user, "shift:read", { organizationId: user.organizationId })) {
    throw new PermissionError();
  }
  if (own) {
    assertCan(user, "attendance:read", { organizationId: user.organizationId });
  }
  const rows = await db.shiftAssignment.findMany({
    where: { employeeId },
    include: assignmentInclude,
    orderBy: { effectiveFrom: "desc" },
  });
  return pickEffective(rows, asOf) as Prisma.ShiftAssignmentGetPayload<{
    include: typeof assignmentInclude;
  }> | null;
}

export async function assignShift(
  user: TenantUser,
  raw: ShiftAssignmentInput,
  ip: string | null,
) {
  assertCan(user, "shift:manage", { organizationId: user.organizationId });
  const input = shiftAssignmentInputSchema.parse(raw);
  const db = getTenantDb(user.organizationId);
  const employee = await db.employee.findFirst({
    where: { id: input.employeeId, deletedAt: null },
  });
  if (!employee) {
    throw new Error("Employee not found");
  }
  const shift = await db.shift.findFirst({ where: { id: input.shiftId } });
  if (!shift) {
    throw new Error("Shift not found");
  }
  const effectiveFrom = parseDateOnly(input.effectiveFrom);
  return withAudit(
    { organizationId: user.organizationId, actorUserId: user.id, ip },
    async (tx) => {
      const open = await tx.shiftAssignment.findFirst({
        where: { employeeId: input.employeeId, effectiveTo: null },
        orderBy: { effectiveFrom: "desc" },
      });
      if (open) {
        if (open.shiftId === input.shiftId) {
          throw new Error("This shift is already current");
        }
        if (effectiveFrom <= open.effectiveFrom) {
          throw new Error("New assignment must start after the current one");
        }
        await tx.shiftAssignment.update(open.id, { effectiveTo: effectiveFrom });
      }
      const after = await tx.shiftAssignment.create({
        employeeId: input.employeeId,
        shiftId: input.shiftId,
        effectiveFrom,
      });
      return {
        result: after,
        action: "CREATE" as const,
        entityType: "ShiftAssignment",
        entityId: after.id,
        before: open,
        after,
      };
    },
  );
}
