import { getTranslations } from "next-intl/server";
import { OrganizationForm } from "@/features/organizations/components/organization-form";
import { getOrganizationOverview } from "@/features/organizations/server/organization-service";
import { requireTenantUser } from "@/features/auth/server/session";
import { can } from "@/lib/permissions/can";

export default async function OrganizationPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const user = await requireTenantUser(locale);
  const t = await getTranslations("Organization");
  const { organization, teams, sites, employeeCount } =
    await getOrganizationOverview(user);
  const canEdit = can(user, "organization:update", {
    organizationId: user.organizationId,
  });

  return (
    <main className="flex flex-col gap-6">
      <div className="flex items-center gap-4">
        {organization.logoPath ? (
          <img
            src={organization.logoPath}
            alt=""
            className="size-16 rounded-xl border border-border object-cover"
          />
        ) : (
          <span className="flex size-16 items-center justify-center rounded-xl border border-foreground bg-foreground text-lg font-medium text-background">
            {organization.name.slice(0, 2).toUpperCase()}
          </span>
        )}
        <div>
          <h1 className="text-2xl font-medium">{organization.name}</h1>
          <p className="text-sm text-muted-foreground">
            {organization.countryCode} · {organization.currency} ·{" "}
            {organization.timezone}
          </p>
        </div>
      </div>
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label={t("people")} value={String(employeeCount)} />
        <Stat label={t("teamsCount")} value={String(teams.length)} />
        <Stat label={t("sitesCount")} value={String(sites.length)} />
        <Stat label={t("role")} value={user.role} />
      </section>
      <section className="rounded-xl border border-border p-4">
        <h2 className="mb-3 text-base font-medium">{t("teams")}</h2>
        {teams.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("noTeams")}</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {teams.map((team) => (
              <li
                key={team.id}
                className="rounded-full border border-foreground px-3 py-1 text-sm"
              >
                {team.name}
              </li>
            ))}
          </ul>
        )}
      </section>
      {canEdit ? (
        <section className="rounded-xl border border-border p-4">
          <h2 className="mb-4 text-base font-medium">{t("editTitle")}</h2>
          <p className="mb-4 text-sm text-muted-foreground">{t("editHint")}</p>
          <OrganizationForm
            submitLabel={t("save")}
            organization={{
              name: organization.name,
              countryCode: organization.countryCode,
              currency: organization.currency,
              timezone: organization.timezone,
              locale: organization.locale,
              logoPath: organization.logoPath,
              teams: teams.map((team) => team.name).join(", "),
            }}
          />
        </section>
      ) : (
        <p className="text-sm text-muted-foreground">{t("readOnly")}</p>
      )}
    </main>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border p-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 text-xl font-medium">{value}</p>
    </div>
  );
}
