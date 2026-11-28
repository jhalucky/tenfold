import { getTranslations } from "next-intl/server";
import { buttonVariants } from "@/components/ui/button";
import { requireTenantUser } from "@/features/auth/server/session";
import { deleteSiteAction } from "@/features/sites/server/actions";
import { listSites } from "@/features/sites/server/site-service";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export default async function SitesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const user = await requireTenantUser(locale);
  const t = await getTranslations("Sites");
  const sites = await listSites(user);

  return (
    <main className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <Link href="/sites/new" className={cn(buttonVariants())}>
          {t("add")}
        </Link>
      </div>
      <ul className="flex flex-col gap-3">
        {sites.length === 0 ? (
          <li className="text-sm text-muted-foreground">{t("empty")}</li>
        ) : (
          sites.map((site) => (
            <li
              key={site.id}
              className="flex flex-col gap-2 rounded-lg border border-border p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="font-medium">{site.name}</p>
                <p className="text-sm text-muted-foreground">{site.address}</p>
                <p className="text-sm text-muted-foreground">
                  {site.lat.toString()}, {site.lng.toString()} · {site.geofenceRadiusM}m
                </p>
              </div>
              <div className="flex gap-2">
                <Link
                  href={`/sites/${site.id}`}
                  className={cn(buttonVariants({ variant: "outline" }))}
                >
                  {t("edit")}
                </Link>
                <form action={deleteSiteAction}>
                  <input type="hidden" name="id" value={site.id} />
                  <button
                    type="submit"
                    className={cn(buttonVariants({ variant: "destructive" }))}
                  >
                    {t("delete")}
                  </button>
                </form>
              </div>
            </li>
          ))
        )}
      </ul>
    </main>
  );
}
