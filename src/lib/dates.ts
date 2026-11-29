export function isValidIanaTimeZone(value: string): boolean {
  try {
    // supportedValuesOf() can omit modern aliases (Asia/Kolkata vs Asia/Calcutta).
    Intl.DateTimeFormat("en-US", { timeZone: value }).format();
    return true;
  } catch {
    return false;
  }
}

export function parseDateOnly(value: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error("Date must be YYYY-MM-DD");
  }
  return new Date(`${value}T00:00:00.000Z`);
}

export function formatDateOnly(value: Date): string {
  return value.toISOString().slice(0, 10);
}

export function dateRangesOverlap(
  aFrom: Date,
  aTo: Date | null,
  bFrom: Date,
  bTo: Date | null,
): boolean {
  const aEnd = aTo ?? new Date("9999-12-31T00:00:00.000Z");
  const bEnd = bTo ?? new Date("9999-12-31T00:00:00.000Z");
  return aFrom < bEnd && bFrom < aEnd;
}
