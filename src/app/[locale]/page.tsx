import { getTranslations } from "next-intl/server";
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
    redirect({ href: "/employees", locale });
  }
  const t = await getTranslations("HomePage");

  return (
    <div className="flex flex-1 flex-col items-center justify-center bg-background px-4 py-16">
      <main className="flex w-full max-w-md flex-col gap-6 text-center">
        <h1 className="text-3xl font-semibold tracking-tight text-foreground">
          {t("title")}
        </h1>
        <p className="text-base leading-7 text-muted-foreground">{t("tagline")}</p>
        <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link href="/signup" className={cn(buttonVariants())}>
            {t("signUp")}
          </Link>
          <Link href="/login" className={cn(buttonVariants({ variant: "outline" }))}>
            {t("login")}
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
  );
}
