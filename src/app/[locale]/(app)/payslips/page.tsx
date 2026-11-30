import { getTranslations } from "next-intl/server";
import { NeedsSiteError } from "@/features/attendance/server/attendance-service";
import { requireTenantUser } from "@/features/auth/server/session";
import { getMonthPayslipPreview } from "@/features/payslips/server/payslip-service";
import { Link } from "@/i18n/navigation";
import { addMonths } from "@/lib/time";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { can } from "@/lib/permissions/can";

export default async function PayslipsPage({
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
  const t = await getTranslations("Payslips");
  let slip;
  try {
    slip = await getMonthPayslipPreview(user, year, month, locale);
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
  const canManageSalary = can(user, "salary:manage", {
    organizationId: user.organizationId,
  });

  return (
    <main className="flex flex-col gap-8">
      <h1 className="text-2xl font-medium">{t("title")}</h1>
      <div className="flex items-center justify-between">
        <Link
          href={`/payslips?year=${prev.year}&month=${prev.month}`}
          className="text-sm underline"
        >
          {t("previous")}
        </Link>
        <h2 className="font-medium">{monthLabel}</h2>
        <Link
          href={`/payslips?year=${next.year}&month=${next.month}`}
          className="text-sm underline"
        >
          {t("next")}
        </Link>
      </div>
      <section className="rounded-2xl border border-border p-6">
        <p className="text-xl font-medium">{slip.employee.fullName}</p>
        <p className="text-sm text-muted-foreground">
          {t("workedDays", { count: slip.workedDays })} · {slip.totalHoursLabel}
          {slip.expectedHoursLabel
            ? ` · ${t("expected", { hours: slip.expectedHoursLabel })}`
            : ""}
          {slip.shiftName ? ` · ${t("shift", { name: slip.shiftName })}` : ""}
        </p>
        {slip.usedShiftCalendar ? (
          <p className="mt-2 text-sm text-muted-foreground">
            {t("late", { hours: slip.lateHoursLabel })} ·{" "}
            {t("overtime", { hours: slip.overtimeHoursLabel })} ·{" "}
            {t("weekOffs", { count: slip.weekOffDays })}
          </p>
        ) : null}
      </section>
      {slip.netLabel ? (
        <section className="rounded-2xl border border-border p-6">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-muted-foreground">
                <th className="pb-3 font-medium">{t("line")}</th>
                <th className="pb-3 font-medium">{t("monthly")}</th>
                <th className="pb-3 text-right font-medium">{t("thisMonth")}</th>
              </tr>
            </thead>
            <tbody>
              {slip.lines.map((line) => (
                <tr key={`${line.kind}-${line.name}`} className="border-t border-border">
                  <td className="py-3">
                    {line.name === "__overtime__" ? t("overtimeLine") : line.name}
                    <span className="ml-2 text-xs text-muted-foreground">
                      {line.kind === "EARNING" ? t("earning") : t("deduction")}
                    </span>
                  </td>
                  <td className="py-3 tabular-nums">{line.monthlyLabel}</td>
                  <td className="py-3 text-right tabular-nums">{line.paidLabel}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <dl className="mt-6 grid gap-2 border-t border-border pt-4 text-sm">
            <div className="flex justify-between">
              <dt>{t("earnings")}</dt>
              <dd className="tabular-nums">{slip.earningsLabel}</dd>
            </div>
            <div className="flex justify-between">
              <dt>{t("deductions")}</dt>
              <dd className="tabular-nums">{slip.deductionsLabel}</dd>
            </div>
            <div className="flex justify-between text-base font-medium">
              <dt>{t("net")}</dt>
              <dd className="tabular-nums">{slip.netLabel}</dd>
            </div>
          </dl>
          <p className="mt-4 text-sm text-muted-foreground">
            {slip.prorated ? t("proratedNote") : t("fullMonthNote")}
          </p>
        </section>
      ) : (
        <section className="rounded-2xl border border-border p-6">
          <p className="text-sm">{t("noStructure")}</p>
          {canManageSalary ? (
            <Link
              href={`/employees/${slip.employee.id}`}
              className="mt-3 inline-block text-sm underline"
            >
              {t("setSalary")}
            </Link>
          ) : null}
        </section>
      )}
      <section className="flex flex-col gap-3 rounded-2xl border border-border p-6">
        <h3 className="font-medium">{t("howTitle")}</h3>
        <ol className="list-decimal space-y-2 pl-5 text-sm text-muted-foreground">
          <li>{t("stepPunches")}</li>
          <li>{t("stepHours")}</li>
          <li>{t("stepPayRules")}</li>
          <li>{t("stepSalary")}</li>
          <li>{t("stepStatutory")}</li>
          <li>{t("stepNet")}</li>
        </ol>
      </section>
    </main>
  );
}
