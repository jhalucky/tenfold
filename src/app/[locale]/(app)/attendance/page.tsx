import { getTranslations } from "next-intl/server";
import { PunchButton } from "@/features/attendance/components/punch-button";
import {
  getPunchBoard,
  NeedsSiteError,
} from "@/features/attendance/server/attendance-service";
import { requireTenantUser } from "@/features/auth/server/session";
import { Link } from "@/i18n/navigation";
import { can } from "@/lib/permissions/can";
import { addMonths, formatTime } from "@/lib/time";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default async function AttendancePage({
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
  const t = await getTranslations("Attendance");

  let board;
  try {
    board = await getPunchBoard(user, year, month);
  } catch (error) {
    if (error instanceof NeedsSiteError) {
      return (
        <main className="flex flex-col gap-4">
          <h1 className="text-2xl font-medium">{t("title")}</h1>
          <p className="text-sm text-muted-foreground">{t("needsSite")}</p>
          <Link href="/sites/new" className={cn(buttonVariants())}>
            {t("goToSites")}
          </Link>
        </main>
      );
    }
    throw error;
  }

  const prev = addMonths(year, month, -1);
  const next = addMonths(year, month, 1);
  const monthLabel = new Intl.DateTimeFormat(locale, {
    month: "long",
    year: "numeric",
  }).format(new Date(year, month - 1, 1));
  const canPunch = can(user, "attendance:punch", {
    organizationId: user.organizationId,
  });

  return (
    <main className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-medium">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{board.employee.fullName}</p>
      </div>
      <section className="rounded-xl border border-border p-4">
        <p className="mb-3 text-sm text-muted-foreground">
          {board.nextType === "IN" ? t("readyIn") : t("readyOut")}
          {board.nextType === "OUT" && board.todayArrival
            ? ` · ${t("since", { time: formatTime(board.todayArrival, board.timeZone) })}`
            : null}
        </p>
        {canPunch ? <PunchButton nextType={board.nextType} /> : null}
        {board.lastPunchCoords ? (
          <p className="mt-3 text-sm text-muted-foreground">
            {t("lastPunch", board.lastPunchCoords)}
          </p>
        ) : null}
      </section>
      <div className="flex items-center justify-between gap-3">
        <Link
          href={`/attendance?year=${prev.year}&month=${prev.month}`}
          className="text-sm underline"
        >
          {t("previous")}
        </Link>
        <h2 className="text-base font-medium">{monthLabel}</h2>
        <Link
          href={`/attendance?year=${next.year}&month=${next.month}`}
          className="text-sm underline"
        >
          {t("next")}
        </Link>
      </div>
      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full min-w-[36rem] text-left text-sm">
          <thead className="bg-muted">
            <tr>
              <th className="px-3 py-2 font-medium">{t("date")}</th>
              <th className="px-3 py-2 font-medium">{t("arrival")}</th>
              <th className="px-3 py-2 font-medium">{t("leaving")}</th>
              <th className="px-3 py-2 font-medium">{t("hours")}</th>
            </tr>
          </thead>
          <tbody>
            {board.days.map((day) => {
              const label = new Intl.DateTimeFormat(locale, {
                weekday: "short",
                day: "numeric",
                month: "short",
              }).format(new Date(`${day.date}T12:00:00.000Z`));
              return (
                <tr
                  key={day.date}
                  className={
                    day.isToday
                      ? "border-t border-border bg-accent/40"
                      : "border-t border-border"
                  }
                >
                  <td className="px-3 py-2">
                    <span className="font-medium">{label}</span>
                    {day.holidayName ? (
                      <span className="mt-0.5 block text-xs text-muted-foreground">
                        {day.holidayName}
                      </span>
                    ) : null}
                  </td>
                  <td className="px-3 py-2">
                    {day.arrival ? formatTime(day.arrival, board.timeZone) : "—"}
                  </td>
                  <td className="px-3 py-2">
                    {day.leaving ? formatTime(day.leaving, board.timeZone) : "—"}
                  </td>
                  <td className="px-3 py-2">
                    {day.hoursLabel}
                    {day.open ? ` ${t("ongoing")}` : ""}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </main>
  );
}
