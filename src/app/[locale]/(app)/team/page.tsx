import { getTranslations } from "next-intl/server";
import { requireTenantUser } from "@/features/auth/server/session";
import { listTeamMembers } from "@/features/employees/server/employee-service";
import { Link, redirect } from "@/i18n/navigation";
import { can } from "@/lib/permissions/can";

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
  const items = await listTeamMembers(user);
  const canViewProfile = can(user, "employee:read", {
    organizationId: user.organizationId,
  });

  return (
    <main className="flex flex-col gap-6">
      <h1 className="text-2xl font-medium">{t("title")}</h1>
      <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {items.length === 0 ? (
          <li className="text-sm text-muted-foreground">{t("empty")}</li>
        ) : (
          items.map((employee) => (
            <li
              key={employee.id}
              className="rounded-xl border border-border p-4"
            >
              <p className="font-medium">{employee.fullName}</p>
              <p className="text-sm text-muted-foreground">
                {employee.employeeCode}
                {employee.assignments[0]
                  ? ` · ${employee.assignments[0].designation} · ${employee.assignments[0].site.name}`
                  : ""}
              </p>
              {canViewProfile ? (
                <Link
                  href={`/employees/${employee.id}`}
                  className="mt-2 inline-block text-sm underline"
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
