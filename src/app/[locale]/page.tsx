import { getTranslations } from "next-intl/server";
import { BrandLogo } from "@/components/brand-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { buttonVariants } from "@/components/ui/button";
import { getTenantUser } from "@/features/auth/server/session";
import { Link, redirect } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const user = await getTenantUser();
  if (user) {
    redirect({ href: "/attendance", locale });
  }
  const t = await getTranslations("HomePage");

  return (
    <div className="flex min-h-full flex-1 flex-col bg-background">
      <header className="flex justify-end px-4 py-4">
        <ThemeToggle />
      </header>
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-16">
        <main className="flex w-full max-w-md flex-col items-center gap-6 text-center">
          <BrandLogo className="h-12" />
          <p className="text-base leading-7 text-muted-foreground">{t("tagline")}</p>
          <div className="flex w-full flex-col gap-3">
            <Link href="/signup" className={cn(buttonVariants())}>
              {t("signUp")}
            </Link>
            <Link
              href="/login/organization"
              className={cn(buttonVariants({ variant: "outline" }))}
            >
              {t("orgLogin")}
            </Link>
            <Link
              href="/login/employee"
              className={cn(buttonVariants({ variant: "outline" }))}
            >
              {t("employeeLogin")}
            </Link>
          </div>
          <nav className="flex items-center justify-center gap-3" aria-label="Language">
            <Link
              href="/"
              locale="en"
              className={cn(buttonVariants({ variant: "ghost" }))}
            >
              {t("english")}
            </Link>
            <Link
              href="/"
              locale="hi"
              className={cn(buttonVariants({ variant: "ghost" }))}
            >
              {t("hindi")}
            </Link>
          </nav>
        </main>
      </div>
    </div>
  );
}
