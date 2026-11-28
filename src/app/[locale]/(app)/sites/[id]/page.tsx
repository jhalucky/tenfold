import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { requireTenantUser } from "@/features/auth/server/session";
import { SiteForm } from "@/features/sites/components/site-form";
import { getSite } from "@/features/sites/server/site-service";

export default async function EditSitePage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  const user = await requireTenantUser(locale);
  const site = await getSite(user, id);
  if (!site) {
    notFound();
  }
  const t = await getTranslations("Sites");

  return (
    <main className="mx-auto flex w-full max-w-lg flex-col gap-6">
      <h1 className="text-2xl font-semibold">{t("edit")}</h1>
      <SiteForm
        site={{
          id: site.id,
          name: site.name,
          address: site.address,
          lat: site.lat.toString(),
          lng: site.lng.toString(),
          geofenceRadiusM: String(site.geofenceRadiusM),
          timezone: site.timezone ?? "",
        }}
      />
    </main>
  );
}
