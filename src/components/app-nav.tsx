import { getTranslations } from "next-intl/server";
import { signOutAction } from "@/features/auth/server/actions";
import type { TenantUser } from "@/features/auth/server/session";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export async function AppNav({ user }: { user: TenantUser }) {
  const t = await getTranslations("Nav");

  return (
    <header className="border-b border-border bg-background">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center justify-between gap-4">
          <Link href="/employees" className="text-base font-semibold">
            Tenfold
          </Link>
          <p className="text-sm text-muted-foreground sm:hidden">{user.name}</p>
        </div>
        <nav className="flex flex-wrap items-center gap-3 text-sm">
          <Link href="/employees" className="underline-offset-4 hover:underline">
            {t("employees")}
          </Link>
          <Link href="/sites" className="underline-offset-4 hover:underline">
            {t("sites")}
          </Link>
          <span className="hidden text-muted-foreground sm:inline">{user.name}</span>
          <form action={signOutAction}>
            <button type="submit" className={cn(buttonVariants({ variant: "outline" }))}>
              {t("signOut")}
            </button>
          </form>
        </nav>
      </div>
    </header>
  );
}
