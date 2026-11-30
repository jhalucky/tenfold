import { getTranslations } from "next-intl/server";
import { BrandLogo } from "@/components/brand-logo";
import { buttonVariants } from "@/components/ui/button";
import { getTenantUser } from "@/features/auth/server/session";
import { Link, redirect } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export default async function LoginChooserPage({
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
      <h1 className="text-2xl font-medium">{t("chooseLogin")}</h1>
      <p className="text-sm text-muted-foreground">{t("chooseLoginHint")}</p>
      <div className="flex flex-col gap-3">
        <Link href="/login/organization" className={cn(buttonVariants())}>
          {t("orgLogin")}
        </Link>
        <Link
          href="/login/employee"
          className={cn(buttonVariants({ variant: "outline" }))}
        >
          {t("employeeLogin")}
        </Link>
      </div>
      <p className="text-sm text-muted-foreground">
        {t("noAccount")}{" "}
        <Link href="/signup" className="underline">
          {t("signUp")}
        </Link>
      </p>
    </main>
  );
}
