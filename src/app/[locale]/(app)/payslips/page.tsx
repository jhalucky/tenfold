import { getTranslations } from "next-intl/server";
import { NeedsSiteError } from "@/features/attendance/server/attendance-service";
import { requireTenantUser } from "@/features/auth/server/session";
import { getMonthPayslipPreview } from "@/features/payslips/server/payslip-service";
import { Link } from "@/i18n/navigation";
import { addMonths } from "@/lib/time";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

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
    slip = await getMonthPayslipPreview(user, year, month);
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

  return (
    <main className="flex flex-col gap-6">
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
      <section className="rounded-xl border border-border p-4">
        <p className="font-medium">{slip.employee.fullName}</p>
        <p className="text-sm text-muted-foreground">
          {t("workedDays", { count: slip.workedDays })} · {slip.totalHoursLabel}
        </p>
      </section>
      <section className="flex flex-col gap-3 rounded-xl border border-border p-4">
        <h3 className="font-medium">{t("howTitle")}</h3>
        <ol className="list-decimal space-y-2 pl-5 text-sm text-muted-foreground">
          <li>{t("stepPunches")}</li>
          <li>{t("stepHours")}</li>
          <li>{t("stepPayRules")}</li>
          <li>{t("stepSalary")}</li>
          <li>{t("stepStatutory")}</li>
          <li>{t("stepNet")}</li>
        </ol>
        <p className="text-sm">{t("notConfigured")}</p>
      </section>
    </main>
  );
}
