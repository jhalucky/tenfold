import { getTranslations } from "next-intl/server";
import { BrandLogo } from "@/components/brand-logo";
import { ForgotPasswordForm } from "@/features/auth/components/auth-form";
import { loginPortalSchema } from "@/features/auth/schema/auth";
import { getTenantUser } from "@/features/auth/server/session";
import { redirect } from "@/i18n/navigation";

export default async function ForgotPasswordPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ portal?: string }>;
}) {
  const { locale } = await params;
  const user = await getTenantUser();
  if (user) {
    redirect({ href: "/attendance", locale });
  }
  const query = await searchParams;
  const portalParsed = loginPortalSchema.safeParse(query.portal);
  const portal = portalParsed.success ? portalParsed.data : "employee";
  const t = await getTranslations("Auth");

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-4 py-12">
      <BrandLogo className="h-10" />
      <h1 className="text-2xl font-medium">{t("forgotTitle")}</h1>
      <p className="text-sm text-muted-foreground">
        {portal === "organization" ? t("forgotOrgHint") : t("forgotEmployeeHint")}
      </p>
      <ForgotPasswordForm portal={portal} />
    </main>
  );
}
