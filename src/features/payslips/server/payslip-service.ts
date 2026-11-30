import type { TenantUser } from "@/features/auth/server/session";
import { getPunchBoard } from "@/features/attendance/server/attendance-service";
import { getCurrentSalaryStructure } from "@/features/salary/server/salary-service";
import { summarizeAnnotatedDays } from "@/features/shifts/server/annotate";
import { getTenantDb } from "@/lib/db";
import { applyBps, formatPaise, scalePaise } from "@/lib/money/paise";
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
  const shiftSummary = summarizeAnnotatedDays(board.days);
  const overtimeBps =
    [...board.days]
      .reverse()
      .find((day) => day.overtimeMultiplierBps != null)?.overtimeMultiplierBps ??
    null;
  const shiftName =
    [...board.days].reverse().find((day) => day.shiftName)?.shiftName ?? null;

  const workedMs = board.days.reduce((sum, day) => sum + day.hoursMs, 0);
  const workedMinutes = Math.floor(workedMs / 60_000);
  const expectedMinutes =
    structure?.expectedMinutesPerMonth ??
    (shiftSummary.scheduledMinutes > 0 ? shiftSummary.scheduledMinutes : null);
  const computed = structure
    ? computePayslipLines(
        structure.components.map((component) => ({
          kind: component.kind,
          name: component.name,
          monthlyPaise: component.monthlyPaise,
        })),
        workedMinutes,
        expectedMinutes,
      )
    : null;

  const monthlyEarnings = structure
    ? structure.components
        .filter((component) => component.kind === "EARNING")
        .reduce((sum, component) => sum + component.monthlyPaise, 0)
    : 0;
  const overtimePaise =
    computed &&
    overtimeBps &&
    expectedMinutes &&
    expectedMinutes > 0 &&
    shiftSummary.overtimeMinutes > 0
      ? applyBps(
          scalePaise(
            monthlyEarnings,
            shiftSummary.overtimeMinutes,
            expectedMinutes,
            { cap: false },
          ),
          overtimeBps,
        )
      : 0;

  const lines = computed
    ? overtimePaise > 0
      ? [
          ...computed.lines,
          {
            kind: "EARNING" as const,
            name: "__overtime__",
            monthlyPaise: 0,
            paidPaise: overtimePaise,
          },
        ]
      : computed.lines
    : [];
  const earningsPaise = (computed?.earningsPaise ?? 0) + overtimePaise;
  const deductionsPaise = computed?.deductionsPaise ?? 0;

  return {
    employee: board.employee,
    currency,
    year,
    month,
    workedDays: board.days.filter((day) => day.arrival).length,
    totalHoursLabel: formatHours(workedMs),
    expectedHoursLabel: expectedMinutes
      ? formatHours(expectedMinutes * 60_000)
      : null,
    lateHoursLabel: formatHours(shiftSummary.lateMinutes * 60_000),
    overtimeHoursLabel: formatHours(shiftSummary.overtimeMinutes * 60_000),
    weekOffDays: shiftSummary.weekOffDays,
    shiftName,
    usedShiftCalendar: shiftSummary.scheduledMinutes > 0,
    prorated: computed?.prorated ?? false,
    lines: lines.map((line) => ({
      ...line,
      paidLabel: formatPaise(line.paidPaise, currency, locale),
      monthlyLabel: formatPaise(line.monthlyPaise, currency, locale),
    })),
    earningsLabel: computed
      ? formatPaise(earningsPaise, currency, locale)
      : null,
    deductionsLabel: computed
      ? formatPaise(deductionsPaise, currency, locale)
      : null,
    netLabel: computed
      ? formatPaise(earningsPaise - deductionsPaise, currency, locale)
      : null,
  };
}
