import { getTranslations } from "next-intl/server";
import { buttonVariants } from "@/components/ui/button";
import { ImportForm } from "@/features/employees/components/import-form";
import { listEmployees } from "@/features/employees/server/employee-service";
import { requireTenantUser } from "@/features/auth/server/session";
import { listSites } from "@/features/sites/server/site-service";
import { Link } from "@/i18n/navigation";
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
    status: typeof raw.status === "string" ? raw.status : undefined,
    page: typeof raw.page === "string" ? raw.page : undefined,
  };
  const [{ items, page, pageCount, query: parsed }, sites] = await Promise.all([
    listEmployees(user, query),
    listSites(user),
  ]);

  return (
    <main className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-medium">{t("title")}</h1>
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
      </div>
      <form className="grid grid-cols-1 gap-3 sm:grid-cols-4" method="get">
        <input
          name="q"
          defaultValue={parsed.q}
          placeholder={t("search")}
          className="h-10 rounded-lg border border-input px-3 text-base"
        />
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
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full min-w-[40rem] text-left text-sm">
          <thead className="bg-muted">
            <tr>
              <th className="px-3 py-2 font-medium">{t("employeeCode")}</th>
              <th className="px-3 py-2 font-medium">{t("fullName")}</th>
              <th className="px-3 py-2 font-medium">{t("site")}</th>
              <th className="px-3 py-2 font-medium">{t("status")}</th>
              <th className="px-3 py-2 font-medium">{t("joinDate")}</th>
              <th className="px-3 py-2 font-medium">{t("login")}</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td className="px-3 py-6 text-muted-foreground" colSpan={6}>
                  {t("empty")}
                </td>
              </tr>
            ) : (
              items.map((employee) => (
                <tr key={employee.id} className="border-t border-border">
                  <td className="px-3 py-2">
                    <Link href={`/employees/${employee.id}`} className="underline">
                      {employee.employeeCode}
                    </Link>
                  </td>
                  <td className="px-3 py-2">{employee.fullName}</td>
                  <td className="px-3 py-2">
                    {employee.assignments[0]?.site.name ?? "—"}
                  </td>
                  <td className="px-3 py-2">
                    {employee.status === "ACTIVE" ? t("active") : t("inactive")}
                  </td>
                  <td className="px-3 py-2">{formatDateOnly(employee.joinDate)}</td>
                  <td className="px-3 py-2">
                    {employee.userId ? (
                      t("hasLogin")
                    ) : (
                      <Link href={`/employees/${employee.id}`} className="underline">
                        {t("invite")}
                      </Link>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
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
      <ImportForm />
    </main>
  );
}
