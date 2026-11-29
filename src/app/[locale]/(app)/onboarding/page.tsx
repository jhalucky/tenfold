import { getTranslations } from "next-intl/server";
import { requireTenantUser } from "@/features/auth/server/session";
import { OnboardingWizard } from "@/features/onboarding/components/onboarding-wizard";
import { getTenantDb } from "@/lib/db";
import { redirect } from "@/i18n/navigation";

export default async function OnboardingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const user = await requireTenantUser(locale);
  const db = getTenantDb(user.organizationId);
  const organization = await db.organization.findCurrent();
  if (!organization) {
    redirect({ href: "/login", locale });
    throw new Error("Organization missing");
  }
  const [sites, teams] = await Promise.all([
    db.site.findMany({ orderBy: { name: "asc" } }),
    db.team.findMany({ orderBy: { name: "asc" } }),
  ]);
  const t = await getTranslations("Onboarding");

  return (
    <main className="mx-auto flex w-full max-w-lg flex-col gap-6">
      <h1 className="text-2xl font-medium">{t("title")}</h1>
      <OnboardingWizard
        organization={{
          name: organization.name,
          countryCode: organization.countryCode,
          currency: organization.currency,
          timezone: organization.timezone,
          locale: organization.locale,
          logoPath: organization.logoPath,
          teams: teams.map((team) => team.name).join(", "),
        }}
        sites={sites.map((site) => ({ id: site.id, name: site.name }))}
        teams={teams.map((team) => ({ id: team.id, name: team.name }))}
      />
    </main>
  );
}
