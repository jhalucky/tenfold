import { getTranslations } from "next-intl/server";
import { EmployeeForm } from "@/features/employees/components/employee-form";
import { requireTenantUser } from "@/features/auth/server/session";
import { listSites } from "@/features/sites/server/site-service";

export default async function NewEmployeePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const user = await requireTenantUser(locale);
  const t = await getTranslations("Employees");
  const sites = await listSites(user);

  return (
    <main className="mx-auto flex w-full max-w-lg flex-col gap-6">
      <h1 className="text-2xl font-semibold">{t("add")}</h1>
      <EmployeeForm sites={sites.map((site) => ({ id: site.id, name: site.name }))} />
    </main>
  );
}
