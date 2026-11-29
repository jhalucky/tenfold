import type { TenantUser } from "@/features/auth/server/session";
import { getPunchBoard } from "@/features/attendance/server/attendance-service";
import { getCurrentSalaryStructure } from "@/features/salary/server/salary-service";
import { getTenantDb } from "@/lib/db";
import { formatPaise } from "@/lib/money/paise";
import { assertCan } from "@/lib/permissions/can";
import { formatHours } from "@/lib/time";
import { computePayslipLines } from "./compute";

export async function getMonthPayslipPreview(
  user: TenantUser,
  year: number,
  month: number,
  locale: string,
) {
  assertCan(user, "payslip:read", { organizationId: user.organizationId });
  const board = await getPunchBoard(user, year, month);
  const db = getTenantDb(user.organizationId);
  const organization = await db.organization.findCurrent();
  const currency = organization?.currency ?? "INR";
  const monthEnd = new Date(Date.UTC(year, month, 0));
  const structure = await getCurrentSalaryStructure(
    user,
    board.employee.id,
    monthEnd,
  );
  const workedMs = board.days.reduce((sum, day) => sum + day.hoursMs, 0);
  const workedMinutes = Math.floor(workedMs / 60_000);
  const workedDays = board.days.filter((day) => day.arrival).length;
  const computed = structure
    ? computePayslipLines(
        structure.components.map((component) => ({
          kind: component.kind,
          name: component.name,
          monthlyPaise: component.monthlyPaise,
        })),
        workedMinutes,
        structure.expectedMinutesPerMonth,
      )
    : null;

  return {
    employee: board.employee,
    currency,
    year,
    month,
    workedDays,
    totalHoursLabel: formatHours(workedMs),
    expectedHoursLabel: structure?.expectedMinutesPerMonth
      ? formatHours(structure.expectedMinutesPerMonth * 60_000)
      : null,
    prorated: computed?.prorated ?? false,
    lines:
      computed?.lines.map((line) => ({
        ...line,
        paidLabel: formatPaise(line.paidPaise, currency, locale),
        monthlyLabel: formatPaise(line.monthlyPaise, currency, locale),
      })) ?? [],
    earningsLabel: computed
      ? formatPaise(computed.earningsPaise, currency, locale)
      : null,
    deductionsLabel: computed
      ? formatPaise(computed.deductionsPaise, currency, locale)
      : null,
    netLabel: computed
      ? formatPaise(computed.netPaise, currency, locale)
      : null,
  };
}
