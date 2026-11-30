export type ShiftRule = {
  startMinutes: number;
  endMinutes: number;
  breakMinutes: number;
  lateGraceMinutes: number;
  overtimeMultiplierBps: number | null;
  offDayCountsAsOvertime: boolean;
  weekOffWeekdays: number[];
};

export type DayKind = "working" | "week_off" | "holiday";

export function spanMinutes(startMinutes: number, endMinutes: number): number {
  if (endMinutes === startMinutes) {
    return 1440;
  }
  if (endMinutes > startMinutes) {
    return endMinutes - startMinutes;
  }
  return endMinutes + 1440 - startMinutes;
}

export function scheduledWorkMinutes(shift: ShiftRule): number {
  return Math.max(0, spanMinutes(shift.startMinutes, shift.endMinutes) - shift.breakMinutes);
}

export function dayKind(
  weekday: number,
  holidayName: string | null,
  weekOffWeekdays: number[],
): DayKind {
  if (holidayName) {
    return "holiday";
  }
  if (weekOffWeekdays.includes(weekday)) {
    return "week_off";
  }
  return "working";
}

export function lateMinutes(
  shift: ShiftRule,
  arrivalMinutesOfDay: number | null,
): number {
  if (arrivalMinutesOfDay == null) {
    return 0;
  }
  let arrived = arrivalMinutesOfDay;
  if (
    shift.endMinutes <= shift.startMinutes &&
    arrived < shift.startMinutes
  ) {
    arrived += 1440;
  }
  return Math.max(0, arrived - shift.startMinutes - shift.lateGraceMinutes);
}

export function overtimeMinutes(
  shift: ShiftRule,
  kind: DayKind,
  workedMinutes: number,
): number {
  if (workedMinutes <= 0) {
    return 0;
  }
  if (kind !== "working") {
    return shift.offDayCountsAsOvertime ? workedMinutes : 0;
  }
  return Math.max(0, workedMinutes - scheduledWorkMinutes(shift));
}

export function pickEffective<T extends { effectiveFrom: Date; effectiveTo: Date | null }>(
  rows: T[],
  asOf: Date,
): T | null {
  const matching = rows.filter((row) => {
    if (row.effectiveFrom > asOf) {
      return false;
    }
    if (row.effectiveTo && row.effectiveTo <= asOf) {
      return false;
    }
    return true;
  });
  matching.sort((a, b) => b.effectiveFrom.getTime() - a.effectiveFrom.getTime());
  return matching[0] ?? null;
}
