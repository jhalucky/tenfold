import { getTranslations } from "next-intl/server";
import { requireTenantUser } from "@/features/auth/server/session";
import {
  deleteHolidayAction,
  importSuggestedHolidaysAction,
} from "@/features/holidays/server/actions";
import { listHolidays } from "@/features/holidays/server/holiday-service";
import { HolidayForm } from "@/features/holidays/components/holiday-form";
import { HolidayCalendar } from "@/components/holiday-calendar";
import { can } from "@/lib/permissions/can";
import { formatDateOnly } from "@/lib/dates";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Link } from "@/i18n/navigation";
import { addMonths } from "@/lib/time";

export default async function HolidaysPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ year?: string; month?: string }>;
}) {
  const { locale } = await params;
  const user = await requireTenantUser(locale);
  const query = await searchParams;
  const now = new Date();
  const year = Number(query.year) || now.getFullYear();
  const month = Number(query.month) || now.getMonth() + 1;
  const holidays = await listHolidays(user, year);
  const t = await getTranslations("Holidays");
  const canManage = can(user, "holiday:manage");
  const prev = addMonths(year, month, -1);
  const next = addMonths(year, month, 1);
  const monthHolidays = holidays.filter((holiday) => {
    const key = formatDateOnly(holiday.date);
    return key.startsWith(`${year}-${String(month).padStart(2, "0")}`);
  });

  return (
    <main className="flex flex-col gap-6">
      <h1 className="text-2xl font-medium">{t("title")}</h1>
      <p className="text-sm text-muted-foreground">{t("hint")}</p>
      {canManage ? (
        <div className="flex flex-col gap-4 rounded-xl border border-border p-4">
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
      <div className="flex items-center justify-between text-sm">
        <Link
          href={`/holidays?year=${prev.year}&month=${prev.month}`}
          className="underline"
        >
          {t("previous")}
        </Link>
        <Link
          href={`/holidays?year=${next.year}&month=${next.month}`}
          className="underline"
        >
          {t("next")}
        </Link>
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <HolidayCalendar
          year={year}
          month={month}
          locale={locale}
          holidays={monthHolidays.map((holiday) => ({
            date: formatDateOnly(holiday.date),
            name: holiday.name,
          }))}
        />
        <ul className="flex flex-col gap-2">
          {monthHolidays.length === 0 ? (
            <li className="text-sm text-muted-foreground">{t("empty")}</li>
          ) : (
            monthHolidays.map((holiday) => (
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
      </div>
    </main>
  );
}
