import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { EmployeeForm } from "@/features/employees/components/employee-form";
import { deleteEmployeeAction } from "@/features/employees/server/actions";
import { getEmployee } from "@/features/employees/server/employee-service";
import { requireTenantUser } from "@/features/auth/server/session";
import { InviteForm } from "@/features/invites/components/invite-form";
import { getPendingInvite } from "@/features/invites/server/invite-service";
import { assignableInviteRoles } from "@/features/invites/schema/invite";
import { listSites } from "@/features/sites/server/site-service";
import { formatDateOnly } from "@/lib/dates";
import { buttonVariants } from "@/components/ui/button";
import { can } from "@/lib/permissions/can";
import { cn } from "@/lib/utils";

export default async function EmployeeDetailPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  const user = await requireTenantUser(locale);
  const canInvite = can(user, "invite:create", {
    organizationId: user.organizationId,
  });
  const [employee, sites, t, inviteT, pendingInvite] = await Promise.all([
    getEmployee(user, id),
    listSites(user),
    getTranslations("Employees"),
    getTranslations("Invites"),
    canInvite ? getPendingInvite(user, id) : Promise.resolve(null),
  ]);
  if (!employee) {
    notFound();
  }
  const current = employee.assignments[0];

  return (
    <main className="mx-auto flex w-full max-w-lg flex-col gap-8">
      <h1 className="text-2xl font-medium">{employee.fullName}</h1>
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
      {canInvite ? (
        <section className="flex flex-col gap-3 rounded-xl border border-border p-4">
          <h2 className="text-lg font-medium">{inviteT("title")}</h2>
          <InviteForm
            employeeId={employee.id}
            email={employee.email}
            roles={assignableInviteRoles(user.role)}
            alreadyHasLogin={Boolean(employee.userId)}
            pendingUntil={
              pendingInvite
                ? pendingInvite.expiresAt.toISOString().slice(0, 10)
                : null
            }
          />
        </section>
      ) : null}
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
