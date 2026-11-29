import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { signOutAction } from "@/features/auth/server/actions";
import type { TenantUser } from "@/features/auth/server/session";
import { BrandLogo } from "@/components/brand-logo";
import { InitialsAvatar } from "@/components/initials-avatar";
import { NAV_ITEMS } from "@/components/nav-items";
import { NavLinks } from "@/components/nav-links";
import { ThemeToggle } from "@/components/theme-toggle";
import { buttonVariants } from "@/components/ui/button";
import { getTenantDb } from "@/lib/db";
import { can } from "@/lib/permissions/can";
import { cn } from "@/lib/utils";

export async function AppShell({
  user,
  children,
}: {
  user: TenantUser;
  children: ReactNode;
}) {
  const t = await getTranslations("Nav");
  const organization = await getTenantDb(user.organizationId).organization.findCurrent();
  const items = NAV_ITEMS.filter((item) =>
    item.actions.some((action) =>
      can(user, action, { organizationId: user.organizationId }),
    ),
  );

  return (
    <div className="flex min-h-full flex-col bg-background lg:flex-row">
      <aside className="border-b border-border bg-sidebar lg:sticky lg:top-0 lg:h-svh lg:w-60 lg:shrink-0 lg:border-r lg:border-b-0">
        <div className="flex h-full flex-col gap-4 px-4 py-4">
          <div className="flex items-center gap-3">
            {organization?.logoPath ? (
              <img
                src={organization.logoPath}
                alt=""
                className="size-9 rounded-lg border border-border object-cover"
              />
            ) : (
              <BrandLogo className="h-9" />
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">
                {organization?.name ?? "Tenfold"}
              </p>
              <p className="truncate text-xs text-muted-foreground">{user.role}</p>
            </div>
          </div>
          <NavLinks items={items} />
          <div className="mt-auto flex flex-wrap items-center gap-2 lg:flex-col lg:items-stretch">
            <div className="flex items-center gap-2">
              <InitialsAvatar name={user.name} size="sm" />
              <p className="truncate text-sm">{user.name}</p>
            </div>
            <ThemeToggle />
            <form action={signOutAction}>
              <button
                type="submit"
                className={cn(buttonVariants({ variant: "outline" }), "w-full")}
              >
                {t("signOut")}
              </button>
            </form>
          </div>
        </div>
      </aside>
      <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</div>
    </div>
  );
}
