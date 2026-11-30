import { getTranslations } from "next-intl/server";
import { BrandLogo } from "@/components/brand-logo";
import { LoginForm } from "@/features/auth/components/auth-form";
import { getTenantUser } from "@/features/auth/server/session";
import { redirect } from "@/i18n/navigation";

export default async function EmployeeLoginPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const user = await getTenantUser();
  if (user) {
    redirect({ href: "/attendance", locale });
  }
  const t = await getTranslations("Auth");

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-4 py-12">
      <BrandLogo className="h-10" />
      <h1 className="text-2xl font-medium">{t("employeeLoginTitle")}</h1>
      <p className="text-sm text-muted-foreground">{t("employeeLoginHint")}</p>
      <LoginForm portal="employee" />
    </main>
  );
}
