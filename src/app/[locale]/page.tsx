import { getTranslations } from "next-intl/server";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export default async function HomePage() {
  const t = await getTranslations("HomePage");

  return (
    <div className="flex flex-1 flex-col items-center justify-center bg-background px-4 py-16">
      <main className="flex w-full max-w-md flex-col gap-6 text-center">
        <h1 className="text-3xl font-semibold tracking-tight text-foreground">
          {t("title")}
        </h1>
        <p className="text-base leading-7 text-muted-foreground">{t("tagline")}</p>
        <p className="text-sm leading-6 text-muted-foreground">{t("setupHint")}</p>
        <nav className="flex items-center justify-center gap-3" aria-label="Language">
          <Link
            href="/"
            locale="en"
            className={cn(buttonVariants({ variant: "outline" }))}
          >
            {t("english")}
          </Link>
          <Link
            href="/"
            locale="hi"
            className={cn(buttonVariants({ variant: "outline" }))}
          >
            {t("hindi")}
          </Link>
        </nav>
      </main>
    </div>
  );
}
