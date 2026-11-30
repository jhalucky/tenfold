import { z } from "zod";

const weekdaySchema = z.coerce.number().int().min(0).max(6);

export const shiftInputSchema = z.object({
  name: z.string().trim().min(1).max(80),
  startTime: z.string().regex(/^\d{1,2}:\d{2}(?::\d{2})?$/),
  endTime: z.string().regex(/^\d{1,2}:\d{2}(?::\d{2})?$/),
  breakMinutes: z.coerce.number().int().min(0).max(720),
  lateGraceMinutes: z.coerce.number().int().min(0).max(180),
  overtimeMultiplier: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value ? value : undefined)),
  offDayCountsAsOvertime: z
    .union([z.literal("on"), z.literal("true"), z.literal("1"), z.literal("")])
    .optional(),
  weekOffWeekdays: z.array(weekdaySchema).default([]),
});

export const shiftAssignmentInputSchema = z.object({
  employeeId: z.string().min(1),
  shiftId: z.string().min(1),
  effectiveFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export type ShiftInput = z.infer<typeof shiftInputSchema>;
export type ShiftAssignmentInput = z.infer<typeof shiftAssignmentInputSchema>;

export function parseMultiplierToBps(raw: string | undefined): number | null {
  if (!raw) {
    return null;
  }
  const match = raw.trim().match(/^(\d+)(?:\.(\d{1,2}))?$/);
  if (!match) {
    throw new Error("Overtime multiplier must look like 1.5");
  }
  const whole = Number(match[1]);
  const fraction = (match[2] ?? "00").padEnd(2, "0");
  const bps = whole * 10_000 + Number(fraction) * 100;
  if (bps < 10_000 || bps > 50_000) {
    throw new Error("Overtime multiplier must be between 1 and 5");
  }
  return bps;
}

export function bpsToMultiplierInput(bps: number | null): string {
  if (bps == null) {
    return "";
  }
  const whole = Math.floor(bps / 10_000);
  const frac = Math.round((bps % 10_000) / 100);
  if (frac === 0) {
    return String(whole);
  }
  return `${whole}.${String(frac).padStart(2, "0").replace(/0$/, "")}`;
}
