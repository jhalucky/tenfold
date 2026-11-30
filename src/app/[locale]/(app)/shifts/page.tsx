import { getTranslations } from "next-intl/server";
import { buttonVariants } from "@/components/ui/button";
import { requireTenantUser } from "@/features/auth/server/session";
import { deleteShiftAction } from "@/features/shifts/server/actions";
import { listShifts } from "@/features/shifts/server/shift-service";
import { scheduledWorkMinutes } from "@/features/shifts/server/rules";
import { Link } from "@/i18n/navigation";
import { can } from "@/lib/permissions/can";
import { formatHours, formatMinutesAsHhMm } from "@/lib/time";
import { cn } from "@/lib/utils";

export default async function ShiftsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const user = await requireTenantUser(locale);
  const t = await getTranslations("Shifts");
  const shifts = await listShifts(user);
  const canManage = can(user, "shift:manage", {
    organizationId: user.organizationId,
  });

  return (
    <main className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-medium">{t("title")}</h1>
          <p className="text-sm text-muted-foreground">{t("hint")}</p>
        </div>
        {canManage ? (
          <Link href="/shifts/new" className={cn(buttonVariants())}>
            {t("add")}
          </Link>
        ) : null}
      </div>
      <ul className="flex flex-col gap-3">
        {shifts.length === 0 ? (
          <li className="text-sm text-muted-foreground">{t("empty")}</li>
        ) : (
          shifts.map((shift) => (
            <li
              key={shift.id}
              className="flex flex-col gap-2 rounded-lg border border-border p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="font-medium">{shift.name}</p>
                <p className="text-sm text-muted-foreground">
                  {formatMinutesAsHhMm(shift.startMinutes)}–
                  {formatMinutesAsHhMm(shift.endMinutes)} ·{" "}
                  {formatHours(scheduledWorkMinutes(shift) * 60_000)}
                </p>
              </div>
              {canManage ? (
                <div className="flex gap-2">
                  <Link
                    href={`/shifts/${shift.id}`}
                    className={cn(buttonVariants({ variant: "outline" }))}
                  >
                    {t("edit")}
                  </Link>
                  <form action={deleteShiftAction}>
                    <input type="hidden" name="id" value={shift.id} />
                    <button
                      type="submit"
                      className={cn(buttonVariants({ variant: "destructive" }))}
                    >
                      {t("delete")}
                    </button>
                  </form>
                </div>
              ) : null}
            </li>
          ))
        )}
      </ul>
    </main>
  );
}
