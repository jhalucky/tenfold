export type DayStatInput = {
  date: string;
  holidayName: string | null;
  weekOff?: boolean;
  hasPunch: boolean;
};

export type AttendanceSlices = {
  present: number;
  holiday: number;
  weekOff: number;
  absent: number;
  remaining: number;
};

export function monthAttendanceSlices(
  days: DayStatInput[],
  todayKey: string,
): AttendanceSlices {
  const slices: AttendanceSlices = {
    present: 0,
    holiday: 0,
    weekOff: 0,
    absent: 0,
    remaining: 0,
  };
  for (const day of days) {
    if (day.holidayName) {
      slices.holiday += 1;
      continue;
    }
    if (day.weekOff) {
      slices.weekOff += 1;
      continue;
    }
    if (day.date > todayKey) {
      slices.remaining += 1;
      continue;
    }
    if (day.hasPunch) {
      slices.present += 1;
    } else {
      slices.absent += 1;
    }
  }
  return slices;
}

export function attendanceRate(slices: AttendanceSlices): number {
  const expected = slices.present + slices.absent;
  if (expected === 0) {
    return 0;
  }
  return Math.round((slices.present / expected) * 100);
}
