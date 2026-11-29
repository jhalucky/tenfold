import { getTranslations } from "next-intl/server";
import { buttonVariants } from "@/components/ui/button";
import { InitialsAvatar } from "@/components/initials-avatar";
import { ImportForm } from "@/features/employees/components/import-form";
import { listEmployees } from "@/features/employees/server/employee-service";
import { requireTenantUser } from "@/features/auth/server/session";
import { listTeams } from "@/features/organizations/server/organization-service";
import { listSites } from "@/features/sites/server/site-service";
import { Link } from "@/i18n/navigation";
import { can } from "@/lib/permissions/can";
import { cn } from "@/lib/utils";
import { formatDateOnly } from "@/lib/dates";

export default async function EmployeesPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  const user = await requireTenantUser(locale);
  const t = await getTranslations("Employees");
  const raw = await searchParams;
  const query = {
    q: typeof raw.q === "string" ? raw.q : undefined,
    siteId: typeof raw.siteId === "string" ? raw.siteId : undefined,
    teamId: typeof raw.teamId === "string" ? raw.teamId : undefined,
    status: typeof raw.status === "string" ? raw.status : undefined,
    page: typeof raw.page === "string" ? raw.page : undefined,
  };
  const deactivated = raw.deactivated === "1";
  const canManage = can(user, "employee:create", {
    organizationId: user.organizationId,
  });
  const canReadSites = can(user, "site:read", {
    organizationId: user.organizationId,
  });
  const [{ items, page, pageCount, query: parsed }, sites, teams] =
    await Promise.all([
      listEmployees(user, query),
      canReadSites ? listSites(user) : Promise.resolve([]),
      listTeams(user),
    ]);

  return (
    <main className="flex flex-col gap-6">
      {deactivated ? (
        <p className="rounded-xl border border-border bg-muted px-4 py-3 text-sm">
          {t("deactivated")}
        </p>
      ) : null}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-medium">{t("title")}</h1>
          {teams.length > 0 ? (
            <p className="text-sm text-muted-foreground">
              {t("teamsLine", { teams: teams.map((team) => team.name).join(", ") })}
            </p>
          ) : null}
        </div>
        {canManage ? (
          <div className="flex flex-wrap gap-2">
            <Link href="/employees/new" className={cn(buttonVariants())}>
              {t("invite")}
            </Link>
            <Link
              href="/employees/new?roster=1"
              className={cn(buttonVariants({ variant: "outline" }))}
            >
              {t("add")}
            </Link>
          </div>
        ) : null}
      </div>
      <form className="grid grid-cols-1 gap-3 sm:grid-cols-5" method="get">
        <input
          name="q"
          defaultValue={parsed.q}
          placeholder={t("search")}
          className="h-10 rounded-lg border border-input px-3 text-base"
        />
        <select
          name="teamId"
          defaultValue={parsed.teamId}
          className="h-10 rounded-lg border border-input px-3 text-base"
        >
          <option value="">{t("allTeams")}</option>
          {teams.map((team) => (
            <option key={team.id} value={team.id}>
              {team.name}
            </option>
          ))}
        </select>
        {canReadSites ? (
          <select
            name="siteId"
            defaultValue={parsed.siteId}
            className="h-10 rounded-lg border border-input px-3 text-base"
          >
            <option value="">{t("allSites")}</option>
            {sites.map((site) => (
              <option key={site.id} value={site.id}>
                {site.name}
              </option>
            ))}
          </select>
        ) : null}
        <select
          name="status"
          defaultValue={parsed.status}
          className="h-10 rounded-lg border border-input px-3 text-base"
        >
          <option value="">{t("allStatuses")}</option>
          <option value="ACTIVE">{t("active")}</option>
          <option value="INACTIVE">{t("inactive")}</option>
        </select>
        <button type="submit" className={cn(buttonVariants({ variant: "outline" }))}>
          {t("filter")}
        </button>
      </form>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {items.length === 0 ? (
          <li className="rounded-xl border border-border p-6 text-sm text-muted-foreground">
            {t("empty")}
          </li>
        ) : (
          items.map((employee) => (
            <li
              key={employee.id}
              className="flex items-start gap-3 rounded-xl border border-border p-4"
            >
              <InitialsAvatar name={employee.fullName} />
              <div className="min-w-0 flex-1">
                <Link href={`/employees/${employee.id}`} className="font-medium">
                  {employee.fullName}
                </Link>
                <p className="text-sm text-muted-foreground">
                  {employee.employeeCode}
                  {employee.team ? ` · ${employee.team.name}` : ""}
                  {employee.assignments[0]
                    ? ` · ${employee.assignments[0].designation} · ${employee.assignments[0].site.name}`
                    : ""}
                </p>
                <p className="text-xs text-muted-foreground">
                  {employee.status === "ACTIVE" ? t("active") : t("inactive")} ·{" "}
                  {formatDateOnly(employee.joinDate)}
                  {employee.userId ? ` · ${t("hasLogin")}` : ""}
                </p>
              </div>
            </li>
          ))
        )}
      </ul>
      <div className="flex items-center justify-between text-sm">
        <span>
          {t("page")} {page} / {pageCount}
        </span>
        <div className="flex gap-2">
          {page > 1 ? (
            <Link href={`/employees?page=${page - 1}`} className="underline">
              {t("previous")}
            </Link>
          ) : null}
          {page < pageCount ? (
            <Link href={`/employees?page=${page + 1}`} className="underline">
              {t("next")}
            </Link>
          ) : null}
        </div>
      </div>
      {canManage ? <ImportForm /> : null}
    </main>
  );
}
