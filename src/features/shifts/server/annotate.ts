import { parseDateOnly } from "@/lib/dates";
import { localMinutesOfDay, weekdayFromDateKey } from "@/lib/time";
import {
  dayKind,
  lateMinutes,
  overtimeMinutes,
  pickEffective,
  scheduledWorkMinutes,
  type DayKind,
  type ShiftRule,
} from "./rules";

export type AssignmentWithShift = {
  effectiveFrom: Date;
  effectiveTo: Date | null;
  shift: ShiftRule & { name?: string };
};

export type AnnotatedDay = {
  date: string;
  kind: DayKind;
  scheduledMinutes: number;
  lateMinutes: number;
  overtimeMinutes: number;
  shiftName: string | null;
  overtimeMultiplierBps: number | null;
};

export function annotateDay(
  date: string,
  holidayName: string | null,
  arrival: Date | null,
  workedMinutes: number,
  assignments: AssignmentWithShift[],
  timeZone: string,
): AnnotatedDay {
  const assignment = pickEffective(assignments, parseDateOnly(date));
  const shift = assignment?.shift ?? null;
  const weekday = weekdayFromDateKey(date);
  const kind = shift
    ? dayKind(weekday, holidayName, shift.weekOffWeekdays)
    : holidayName
      ? "holiday"
      : "working";
  if (!shift) {
    return {
      date,
      kind,
      scheduledMinutes: 0,
      lateMinutes: 0,
      overtimeMinutes: 0,
      shiftName: null,
      overtimeMultiplierBps: null,
    };
  }
  const scheduled =
    kind === "working" ? scheduledWorkMinutes(shift) : 0;
  const arrivalMins = arrival ? localMinutesOfDay(arrival, timeZone) : null;
  return {
    date,
    kind,
    scheduledMinutes: scheduled,
    lateMinutes: kind === "working" ? lateMinutes(shift, arrivalMins) : 0,
      overtimeMinutes: overtimeMinutes(shift, kind, workedMinutes),
      shiftName: shift.name ?? null,
      overtimeMultiplierBps: shift.overtimeMultiplierBps,
  };
}

export function summarizeAnnotatedDays(days: AnnotatedDay[]) {
  return days.reduce(
    (sum, day) => ({
      scheduledMinutes: sum.scheduledMinutes + day.scheduledMinutes,
      lateMinutes: sum.lateMinutes + day.lateMinutes,
      overtimeMinutes: sum.overtimeMinutes + day.overtimeMinutes,
      weekOffDays: sum.weekOffDays + (day.kind === "week_off" ? 1 : 0),
    }),
    {
      scheduledMinutes: 0,
      lateMinutes: 0,
      overtimeMinutes: 0,
      weekOffDays: 0,
    },
  );
}
