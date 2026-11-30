import { getTranslations } from "next-intl/server";
import { PunchButton } from "@/features/attendance/components/punch-button";
import {
  getPunchBoard,
  NeedsSiteError,
} from "@/features/attendance/server/attendance-service";
import { requireTenantUser } from "@/features/auth/server/session";
import { HolidayCalendar } from "@/components/holiday-calendar";
import { InitialsAvatar } from "@/components/initials-avatar";
import { LiveClock } from "@/components/live-clock";
import { MonoPie } from "@/components/mono-pie";
import { Link } from "@/i18n/navigation";
import { can } from "@/lib/permissions/can";
import { addMonths, formatHours, formatTime } from "@/lib/time";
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
  const { slices } = board.stats;
  const holidays = board.days
    .filter((day) => day.holidayName)
    .map((day) => ({ date: day.date, name: day.holidayName ?? "" }));

  return (
    <main className="flex flex-col gap-10">
      <div className="flex items-center gap-4">
        <InitialsAvatar name={board.employee.fullName} size="lg" />
        <div>
          <h1 className="text-3xl font-medium">{t("title")}</h1>
          <p className="text-sm text-muted-foreground">{board.employee.fullName}</p>
        </div>
      </div>

      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="flex flex-col justify-between gap-6 rounded-2xl border border-border p-8 xl:col-span-4">
          <p className="text-sm text-muted-foreground">
            {board.nextType === "IN" ? t("readyIn") : t("readyOut")}
            {board.nextType === "OUT" && board.todayArrival
              ? ` · ${t("since", { time: formatTime(board.todayArrival, board.timeZone) })}`
              : null}
          </p>
          <LiveClock timeZone={board.timeZone} />
          {canPunch ? <PunchButton nextType={board.nextType} /> : null}
          {board.lastPunchCoords ? (
            <p className="text-xs text-muted-foreground">
              {t("lastPunch", board.lastPunchCoords)}
            </p>
          ) : null}
        </div>
        <div className="rounded-2xl border border-border p-8 xl:col-span-4">
          <p className="mb-6 text-sm font-medium">{t("monthMix")}</p>
          <MonoPie
            slices={[
              {
                key: "present",
                label: t("present"),
                value: slices.present,
                fill: "var(--foreground)",
              },
              {
                key: "holiday",
                label: t("holiday"),
                value: slices.holiday,
                fill: "color-mix(in oklch, var(--foreground) 45%, var(--background))",
              },
              {
                key: "weekOff",
                label: t("weekOff"),
                value: slices.weekOff,
                fill: "color-mix(in oklch, var(--foreground) 30%, var(--background))",
              },
              {
                key: "absent",
                label: t("absent"),
                value: slices.absent,
                fill: "color-mix(in oklch, var(--foreground) 18%, var(--background))",
              },
              {
                key: "remaining",
                label: t("remaining"),
                value: slices.remaining,
                fill: "var(--background)",
              },
            ]}
          />
        </div>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:col-span-4">
          <Stat label={t("thisWeek")} value={formatHours(board.stats.weekHoursMs)} />
          <Stat
            label={t("avgHours")}
            value={formatHours(board.stats.avgHoursMs)}
          />
          <Stat
            label={t("attendancePct")}
            value={`${board.stats.attendancePct}%`}
          />
          <Stat
            label={t("monthHours")}
            value={formatHours(board.stats.monthHoursMs)}
          />
        </div>
      </section>

      <div className="grid grid-cols-1 gap-8 xl:grid-cols-12">
        <div className="xl:col-span-4">
          <HolidayCalendar
            year={year}
            month={month}
            locale={locale}
            holidays={holidays}
          />
        </div>
        <div className="flex min-w-0 flex-col gap-4 xl:col-span-8">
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
          <div className="overflow-x-auto rounded-2xl border border-border">
            <table className="w-full min-w-[36rem] text-left text-sm">
              <thead className="bg-muted">
                <tr>
                  <th className="px-4 py-3 font-medium">{t("date")}</th>
                  <th className="px-4 py-3 font-medium">{t("arrival")}</th>
                  <th className="px-4 py-3 font-medium">{t("leaving")}</th>
                  <th className="px-4 py-3 font-medium">{t("hours")}</th>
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
                      <td className="px-4 py-3">
                        <span className="font-medium">{label}</span>
                        {day.holidayName ? (
                          <span className="mt-0.5 block text-xs text-muted-foreground">
                            {day.holidayName}
                          </span>
                        ) : day.kind === "week_off" ? (
                          <span className="mt-0.5 block text-xs text-muted-foreground">
                            {t("weekOff")}
                          </span>
                        ) : null}
                      </td>
                      <td className="px-4 py-3">
                        {day.arrival
                          ? formatTime(day.arrival, board.timeZone)
                          : "—"}
                      </td>
                      <td className="px-4 py-3">
                        {day.leaving
                          ? formatTime(day.leaving, board.timeZone)
                          : "—"}
                      </td>
                      <td className="px-4 py-3">
                        {day.hoursLabel}
                        {day.open ? ` ${t("ongoing")}` : ""}
                        {day.lateMinutes > 0
                          ? ` · ${t("lateMins", { count: day.lateMinutes })}`
                          : ""}
                        {day.overtimeMinutes > 0
                          ? ` · ${t("otMins", { count: day.overtimeMinutes })}`
                          : ""}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-h-28 flex-col justify-between rounded-2xl border border-border p-6">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="text-2xl font-medium tabular-nums">{value}</p>
    </div>
  );
}
