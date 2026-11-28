import { getTranslations } from "next-intl/server";
import { SiteForm } from "@/features/sites/components/site-form";

export default async function NewSitePage() {
  const t = await getTranslations("Sites");
  return (
    <main className="mx-auto flex w-full max-w-lg flex-col gap-6">
      <h1 className="text-2xl font-semibold">{t("add")}</h1>
      <SiteForm />
    </main>
  );
}
