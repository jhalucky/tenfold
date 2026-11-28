import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { EmployeeForm } from "@/features/employees/components/employee-form";
import { deleteEmployeeAction } from "@/features/employees/server/actions";
import { getEmployee } from "@/features/employees/server/employee-service";
import { requireTenantUser } from "@/features/auth/server/session";
import { listSites } from "@/features/sites/server/site-service";
import { formatDateOnly } from "@/lib/dates";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default async function EmployeeDetailPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  const user = await requireTenantUser(locale);
  const [employee, sites, t] = await Promise.all([
    getEmployee(user, id),
    listSites(user),
    getTranslations("Employees"),
  ]);
  if (!employee) {
    notFound();
  }
  const current = employee.assignments[0];

  return (
    <main className="mx-auto flex w-full max-w-lg flex-col gap-8">
      <h1 className="text-2xl font-semibold">{employee.fullName}</h1>
      <EmployeeForm
        sites={sites.map((site) => ({ id: site.id, name: site.name }))}
        employee={{
          id: employee.id,
          employeeCode: employee.employeeCode,
          fullName: employee.fullName,
          phone: employee.phone,
          email: employee.email,
          joinDate: employee.joinDate,
          status: employee.status,
          siteId: current?.siteId ?? "",
          designation: current?.designation ?? "",
          effectiveFrom: current?.effectiveFrom ?? employee.joinDate,
        }}
      />
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-medium">{t("assignmentHistory")}</h2>
        <ul className="flex flex-col gap-2 text-sm">
          {employee.assignments.map((assignment) => (
            <li key={assignment.id} className="rounded-lg border border-border p-3">
              <p className="font-medium">{assignment.site.name}</p>
              <p>{assignment.designation}</p>
              <p className="text-muted-foreground">
                {formatDateOnly(assignment.effectiveFrom)}
                {" → "}
                {assignment.effectiveTo
                  ? formatDateOnly(assignment.effectiveTo)
                  : t("current")}
              </p>
            </li>
          ))}
        </ul>
      </section>
      <form action={deleteEmployeeAction}>
        <input type="hidden" name="id" value={employee.id} />
        <button type="submit" className={cn(buttonVariants({ variant: "destructive" }))}>
          {t("delete")}
        </button>
      </form>
    </main>
  );
}
