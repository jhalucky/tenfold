import type { EmployeeAssignment } from "@prisma/client";
import { dateRangesOverlap } from "@/lib/dates";

export function hasOverlappingAssignment(
  existing: Array<Pick<EmployeeAssignment, "id" | "effectiveFrom" | "effectiveTo">>,
  incoming: { effectiveFrom: Date; effectiveTo: Date | null; ignoreId?: string },
): boolean {
  return existing.some((row) => {
    if (incoming.ignoreId && row.id === incoming.ignoreId) {
      return false;
    }
    return dateRangesOverlap(
      row.effectiveFrom,
      row.effectiveTo,
      incoming.effectiveFrom,
      incoming.effectiveTo,
    );
  });
}
