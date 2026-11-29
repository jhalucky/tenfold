import { getTranslations } from "next-intl/server";
import { EmployeeForm } from "@/features/employees/components/employee-form";
import { requireTenantUser } from "@/features/auth/server/session";
import { InviteForm } from "@/features/invites/components/invite-form";
import { assignableInviteRoles } from "@/features/invites/schema/invite";
import { listTeams } from "@/features/organizations/server/organization-service";
import { listSites } from "@/features/sites/server/site-service";
import { Link } from "@/i18n/navigation";
import { can } from "@/lib/permissions/can";
import { redirect } from "@/i18n/navigation";

export default async function NewEmployeePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ roster?: string }>;
}) {
  const { locale } = await params;
  const query = await searchParams;
  const user = await requireTenantUser(locale);
  const t = await getTranslations("Employees");
  const inviteT = await getTranslations("Invites");
  const [sites, teams] = await Promise.all([listSites(user), listTeams(user)]);
  const rosterOnly = query.roster === "1";
  const canInvite = can(user, "invite:create", {
    organizationId: user.organizationId,
  });

  if (!rosterOnly && !canInvite) {
    redirect({ href: "/employees", locale });
  }

  if (rosterOnly) {
    return (
      <main className="mx-auto flex w-full max-w-lg flex-col gap-6">
        <h1 className="text-2xl font-medium">{t("add")}</h1>
        <p className="text-sm text-muted-foreground">{t("rosterHint")}</p>
        <EmployeeForm
          sites={sites.map((site) => ({ id: site.id, name: site.name }))}
          teams={teams.map((team) => ({ id: team.id, name: team.name }))}
        />
        {canInvite ? (
          <Link href="/employees/new" className="text-sm underline">
            {inviteT("title")}
          </Link>
        ) : null}
      </main>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-lg flex-col gap-6">
      <h1 className="text-2xl font-medium">{inviteT("title")}</h1>
      {sites.length === 0 ? (
        <p className="text-sm text-muted-foreground">{inviteT("needsSite")}</p>
      ) : (
        <InviteForm
          roles={assignableInviteRoles(user.role)}
          sites={sites.map((site) => ({ id: site.id, name: site.name }))}
        />
      )}
      <Link href="/employees/new?roster=1" className="text-sm underline">
        {t("addWithoutInvite")}
      </Link>
    </main>
  );
}
