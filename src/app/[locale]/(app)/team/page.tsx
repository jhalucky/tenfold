import { getTranslations } from "next-intl/server";
import { getTeamMonthHours } from "@/features/attendance/server/attendance-service";
import { requireTenantUser } from "@/features/auth/server/session";
import { listTeamMembers } from "@/features/employees/server/employee-service";
import { InitialsAvatar } from "@/components/initials-avatar";
import { Link, redirect } from "@/i18n/navigation";
import { can } from "@/lib/permissions/can";
import { formatHours } from "@/lib/time";

export default async function TeamPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const user = await requireTenantUser(locale);
  if (!can(user, "attendance:read_team") && !can(user, "employee:read")) {
    redirect({ href: "/attendance", locale });
  }
  const t = await getTranslations("Team");
  const now = new Date();
  const [items, hours] = await Promise.all([
    listTeamMembers(user),
    getTeamMonthHours(user, now.getFullYear(), now.getMonth() + 1),
  ]);
  const canViewProfile = can(user, "employee:read", {
    organizationId: user.organizationId,
  });
  const totalMs = [...hours.values()].reduce((sum, value) => sum + value, 0);
  const avgMs = items.length === 0 ? 0 : Math.round(totalMs / items.length);

  return (
    <main className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-medium">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
      </div>
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-border p-4">
          <p className="text-sm text-muted-foreground">{t("people")}</p>
          <p className="mt-1 text-xl font-medium">{items.length}</p>
        </div>
        <div className="rounded-xl border border-border p-4">
          <p className="text-sm text-muted-foreground">{t("avgHours")}</p>
          <p className="mt-1 text-xl font-medium tabular-nums">
            {formatHours(avgMs)}
          </p>
        </div>
        <div className="rounded-xl border border-border p-4">
          <p className="text-sm text-muted-foreground">{t("monthHours")}</p>
          <p className="mt-1 text-xl font-medium tabular-nums">
            {formatHours(totalMs)}
          </p>
        </div>
      </section>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.length === 0 ? (
          <li className="text-sm text-muted-foreground">{t("empty")}</li>
        ) : (
          items.map((employee) => (
            <li
              key={employee.id}
              className="flex flex-col gap-3 rounded-xl border border-border p-4"
            >
              <div className="flex items-center gap-3">
                <InitialsAvatar name={employee.fullName} />
                <div className="min-w-0">
                  <p className="truncate font-medium">{employee.fullName}</p>
                  <p className="truncate text-sm text-muted-foreground">
                    {employee.employeeCode}
                    {employee.team ? ` · ${employee.team.name}` : ""}
                  </p>
                </div>
              </div>
              <p className="text-sm text-muted-foreground">
                {employee.assignments[0]
                  ? `${employee.assignments[0].designation} · ${employee.assignments[0].site.name}`
                  : t("unassigned")}
              </p>
              <p className="text-sm">
                {t("hoursThisMonth")}:{" "}
                <span className="font-medium tabular-nums">
                  {formatHours(hours.get(employee.id) ?? 0)}
                </span>
              </p>
              {canViewProfile ? (
                <Link
                  href={`/employees/${employee.id}`}
                  className="text-sm underline"
                >
                  {t("view")}
                </Link>
              ) : null}
            </li>
          ))
        )}
      </ul>
    </main>
  );
}
