import type { TenantUser } from "@/features/auth/server/session";
import { getPunchBoard } from "@/features/attendance/server/attendance-service";
import { getTenantDb } from "@/lib/db";
import { assertCan } from "@/lib/permissions/can";
import { formatHours } from "@/lib/time";

export async function getMonthPayslipPreview(
  user: TenantUser,
  year: number,
  month: number,
) {
  assertCan(user, "payslip:read", { organizationId: user.organizationId });
  const board = await getPunchBoard(user, year, month);
  const db = getTenantDb(user.organizationId);
  const organization = await db.organization.findCurrent();
  const workedDays = board.days.filter((day) => day.arrival).length;
  const totalMs = board.days.reduce((sum, day) => sum + day.hoursMs, 0);

  return {
    employee: board.employee,
    currency: organization?.currency ?? "INR",
    year,
    month,
    workedDays,
    totalHoursLabel: formatHours(totalMs),
    days: board.days,
    pipeline: [
      "punches",
      "hours",
      "payRules",
      "salaryStructure",
      "statutory",
      "netPay",
    ] as const,
  };
}
