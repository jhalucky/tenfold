import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { requireTenantUser } from "@/features/auth/server/session";
import { ShiftForm } from "@/features/shifts/components/shift-form";
import { getShift } from "@/features/shifts/server/shift-service";
import { bpsToMultiplierInput } from "@/features/shifts/schema/shift";
import { assertCan } from "@/lib/permissions/can";
import { formatMinutesAsHhMm } from "@/lib/time";

export default async function EditShiftPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  const user = await requireTenantUser(locale);
  assertCan(user, "shift:manage", { organizationId: user.organizationId });
  const shift = await getShift(user, id);
  if (!shift) {
    notFound();
  }
  const t = await getTranslations("Shifts");
  return (
    <main className="mx-auto flex w-full max-w-lg flex-col gap-6">
      <h1 className="text-2xl font-medium">{t("edit")}</h1>
      <ShiftForm
        shift={{
          id: shift.id,
          name: shift.name,
          startTime: formatMinutesAsHhMm(shift.startMinutes),
          endTime: formatMinutesAsHhMm(shift.endMinutes),
          breakMinutes: String(shift.breakMinutes),
          lateGraceMinutes: String(shift.lateGraceMinutes),
          overtimeMultiplier: bpsToMultiplierInput(shift.overtimeMultiplierBps),
          offDayCountsAsOvertime: shift.offDayCountsAsOvertime,
          weekOffWeekdays: shift.weekOffWeekdays,
        }}
      />
    </main>
  );
}
