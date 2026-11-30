import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { EmployeeForm } from "@/features/employees/components/employee-form";
import { deleteEmployeeAction } from "@/features/employees/server/actions";
import { getEmployee } from "@/features/employees/server/employee-service";
import { requireTenantUser } from "@/features/auth/server/session";
import { InviteForm } from "@/features/invites/components/invite-form";
import { getPendingInvite } from "@/features/invites/server/invite-service";
import { assignableInviteRoles } from "@/features/invites/schema/invite";
import { InitialsAvatar } from "@/components/initials-avatar";
import { listTeams } from "@/features/organizations/server/organization-service";
import { IssueResetForm } from "@/features/auth/components/issue-reset-form";
import { SalaryForm, linesFromStructure } from "@/features/salary/components/salary-form";
import { getCurrentSalaryStructure } from "@/features/salary/server/salary-service";
import { AssignShiftForm } from "@/features/shifts/components/assign-shift-form";
import {
  getCurrentShiftAssignment,
  listShifts,
} from "@/features/shifts/server/shift-service";
import { listSites } from "@/features/sites/server/site-service";
import { formatDateOnly } from "@/lib/dates";
import { getTenantDb } from "@/lib/db";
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
  const canEdit = can(user, "employee:update", {
    organizationId: user.organizationId,
  });
  const canDelete = can(user, "employee:delete", {
    organizationId: user.organizationId,
  });
  const canReadSites = can(user, "site:read", {
    organizationId: user.organizationId,
  });
  const canManageSalary = can(user, "salary:manage", {
    organizationId: user.organizationId,
  });
  const canManageShift = can(user, "shift:manage", {
    organizationId: user.organizationId,
  });
  const canReadShifts = can(user, "shift:read", {
    organizationId: user.organizationId,
  });
  const [employee, sites, teams, t, inviteT, pendingInvite, salaryT, shiftT, organization] =
    await Promise.all([
    getEmployee(user, id),
    canReadSites ? listSites(user) : Promise.resolve([]),
    listTeams(user),
    getTranslations("Employees"),
    getTranslations("Invites"),
    canInvite ? getPendingInvite(user, id) : Promise.resolve(null),
    getTranslations("Salary"),
    getTranslations("Shifts"),
    getTenantDb(user.organizationId).organization.findCurrent(),
  ]);
  const salary = canManageSalary
    ? await getCurrentSalaryStructure(user, id, new Date())
    : null;
  const shifts = canReadShifts ? await listShifts(user) : [];
  const shiftAssignment = canManageShift
    ? await getCurrentShiftAssignment(user, id, new Date())
    : null;
  if (!employee) {
    notFound();
  }
  const current = employee.assignments[0];

  return (
    <main className="mx-auto flex w-full max-w-lg flex-col gap-8">
      <div className="flex items-center gap-3">
        <InitialsAvatar name={employee.fullName} size="lg" />
        <div>
          <h1 className="text-2xl font-medium">{employee.fullName}</h1>
          <p className="text-sm text-muted-foreground">
            {employee.employeeCode}
            {employee.team ? ` · ${employee.team.name}` : ""}
          </p>
        </div>
      </div>
      {canEdit ? (
      <EmployeeForm
        sites={sites.map((site) => ({ id: site.id, name: site.name }))}
        teams={teams.map((team) => ({ id: team.id, name: team.name }))}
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
          teamId: employee.teamId,
        }}
      />
      ) : (
        <section className="rounded-xl border border-border p-4 text-sm">
          <p>{employee.phone}</p>
          <p>{employee.email ?? "—"}</p>
          <p className="text-muted-foreground">
            {current
              ? `${current.designation} · ${current.site.name}`
              : t("empty")}
          </p>
        </section>
      )}
      {canInvite ? (
        <section className="flex flex-col gap-3 rounded-xl border border-border p-4">
          <h2 className="text-lg font-medium">{inviteT("title")}</h2>
          {employee.userId ? <IssueResetForm employeeId={employee.id} /> : null}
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
      {canManageShift ? (
        <section className="flex flex-col gap-3 rounded-xl border border-border p-4">
          <h2 className="text-lg font-medium">{shiftT("assignTitle")}</h2>
          <p className="text-sm text-muted-foreground">{shiftT("assignHint")}</p>
          <AssignShiftForm
            employeeId={employee.id}
            shifts={shifts.map((shift) => ({ id: shift.id, name: shift.name }))}
            current={
              shiftAssignment
                ? {
                    shiftId: shiftAssignment.shiftId,
                    shiftName: shiftAssignment.shift.name,
                    effectiveFrom: formatDateOnly(shiftAssignment.effectiveFrom),
                  }
                : undefined
            }
          />
        </section>
      ) : null}
      {canManageSalary ? (
        <section className="flex flex-col gap-3 rounded-xl border border-border p-4">
          <h2 className="text-lg font-medium">{salaryT("title")}</h2>
          <p className="text-sm text-muted-foreground">{salaryT("hint")}</p>
          <SalaryForm
            employeeId={employee.id}
            currency={organization?.currency ?? "INR"}
            current={
              salary
                ? {
                    effectiveFrom: formatDateOnly(salary.effectiveFrom),
                    expectedHoursPerMonth: salary.expectedMinutesPerMonth
                      ? String(Math.round(salary.expectedMinutesPerMonth / 60))
                      : "",
                    lines: linesFromStructure(salary),
                  }
                : undefined
            }
          />
        </section>
      ) : null}
      {canDelete ? (
      <form action={deleteEmployeeAction}>
        <input type="hidden" name="id" value={employee.id} />
        <button type="submit" className={cn(buttonVariants({ variant: "destructive" }))}>
          {t("delete")}
        </button>
      </form>
      ) : null}
    </main>
  );
}
