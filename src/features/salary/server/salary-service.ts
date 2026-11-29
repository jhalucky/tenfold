import { Prisma } from "@prisma/client";
import type { TenantUser } from "@/features/auth/server/session";
import { withAudit } from "@/lib/audit/with-audit";
import { parseDateOnly } from "@/lib/dates";
import { getTenantDb } from "@/lib/db";
import { parseRupeesToPaise } from "@/lib/money/paise";
import { assertCan, can, PermissionError } from "@/lib/permissions/can";
import {
  salaryStructureInputSchema,
  type SalaryStructureInput,
} from "../schema/salary";

const structureInclude = {
  components: { orderBy: { sortOrder: "asc" as const } },
};

export async function getCurrentSalaryStructure(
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
  if (!own && !can(user, "salary:read", { organizationId: user.organizationId })) {
    throw new PermissionError();
  }
  if (own) {
    assertCan(user, "payslip:read", { organizationId: user.organizationId });
  }
  return db.salaryStructure.findFirst({
    where: {
      employeeId,
      effectiveFrom: { lte: asOf },
      OR: [{ effectiveTo: null }, { effectiveTo: { gt: asOf } }],
    },
    include: structureInclude,
    orderBy: { effectiveFrom: "desc" },
  }) as Promise<Prisma.SalaryStructureGetPayload<{
    include: typeof structureInclude;
  }> | null>;
}

export async function saveSalaryStructure(
  user: TenantUser,
  raw: SalaryStructureInput,
  ip: string | null,
) {
  assertCan(user, "salary:manage", { organizationId: user.organizationId });
  const input = salaryStructureInputSchema.parse(raw);
  const db = getTenantDb(user.organizationId);
  const employee = await db.employee.findFirst({
    where: { id: input.employeeId, deletedAt: null },
  });
  if (!employee) {
    throw new Error("Employee not found");
  }

  const lines = input.lines.map((line) => ({
    kind: line.kind,
    name: line.name,
    monthlyPaise: parseRupeesToPaise(line.monthlyRupees),
  }));
  if (!lines.some((line) => line.kind === "EARNING")) {
    throw new Error("Add at least one earning line");
  }

  let expectedMinutes: number | null = null;
  if (input.expectedHoursPerMonth) {
    const hours = Number(input.expectedHoursPerMonth);
    if (!Number.isFinite(hours) || hours <= 0 || hours > 744) {
      throw new Error("Expected hours must be between 1 and 744");
    }
    expectedMinutes = Math.round(hours * 60);
  }

  const effectiveFrom = parseDateOnly(input.effectiveFrom);

  return withAudit(
    { organizationId: user.organizationId, actorUserId: user.id, ip },
    async (tx) => {
      const open = await tx.salaryStructure.findFirst({
        where: { employeeId: input.employeeId, effectiveTo: null },
        orderBy: { effectiveFrom: "desc" },
      });
      if (open) {
        if (effectiveFrom <= open.effectiveFrom) {
          throw new Error("New structure must start after the current one");
        }
        await tx.salaryStructure.update(open.id, { effectiveTo: effectiveFrom });
      }
      const created = await tx.salaryStructure.create({
        employeeId: input.employeeId,
        effectiveFrom,
        expectedMinutesPerMonth: expectedMinutes,
      });
      for (const [index, line] of lines.entries()) {
        await tx.salaryComponent.create({
          structureId: created.id,
          kind: line.kind,
          name: line.name,
          monthlyPaise: line.monthlyPaise,
          sortOrder: index,
        });
      }
      const after = await tx.salaryStructure.findFirst({
        where: { id: created.id },
        include: structureInclude,
      });
      return {
        result: after,
        action: "CREATE" as const,
        entityType: "SalaryStructure",
        entityId: created.id,
        before: open,
        after,
      };
    },
  );
}
