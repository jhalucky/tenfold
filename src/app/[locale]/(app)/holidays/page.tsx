import { getTranslations } from "next-intl/server";
import { requireTenantUser } from "@/features/auth/server/session";
import {
  deleteHolidayAction,
  importSuggestedHolidaysAction,
} from "@/features/holidays/server/actions";
import { listHolidays } from "@/features/holidays/server/holiday-service";
import { HolidayForm } from "@/features/holidays/components/holiday-form";
import { can } from "@/lib/permissions/can";
import { formatDateOnly } from "@/lib/dates";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default async function HolidaysPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const user = await requireTenantUser(locale);
  const year = new Date().getFullYear();
  const holidays = await listHolidays(user, year);
  const t = await getTranslations("Holidays");
  const canManage = can(user, "holiday:manage");

  return (
    <main className="flex flex-col gap-6">
      <h1 className="text-2xl font-medium">{t("title")}</h1>
      <p className="text-sm text-muted-foreground">{t("hint")}</p>
      {canManage ? (
        <div className="flex flex-col gap-4">
          <HolidayForm />
          <form action={importSuggestedHolidaysAction}>
            <input type="hidden" name="year" value={year} />
            <input type="hidden" name="locale" value={locale} />
            <button type="submit" className={cn(buttonVariants({ variant: "outline" }))}>
              {t("importNational")}
            </button>
          </form>
        </div>
      ) : null}
      <ul className="flex flex-col gap-2">
        {holidays.length === 0 ? (
          <li className="text-sm text-muted-foreground">{t("empty")}</li>
        ) : (
          holidays.map((holiday) => (
            <li
              key={holiday.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-border px-4 py-3"
            >
              <div>
                <p className="font-medium">{holiday.name}</p>
                <p className="text-sm text-muted-foreground">
                  {formatDateOnly(holiday.date)}
                </p>
              </div>
              {canManage ? (
                <form action={deleteHolidayAction}>
                  <input type="hidden" name="id" value={holiday.id} />
                  <button type="submit" className="text-sm underline">
                    {t("remove")}
                  </button>
                </form>
              ) : null}
            </li>
          ))
        )}
      </ul>
    </main>
  );
}
