import type { ReactNode } from "react";
import type { TenantUser } from "@/features/auth/server/session";
import { BrandLogo } from "@/components/brand-logo";
import { NAV_ITEMS } from "@/components/nav-items";
import { NavLinks } from "@/components/nav-links";
import { ProfileMenu } from "@/components/profile-menu";
import { getTenantDb } from "@/lib/db";
import { can } from "@/lib/permissions/can";

export async function AppShell({
  user,
  children,
}: {
  user: TenantUser;
  children: ReactNode;
}) {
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
          <div className="mt-auto">
            <ProfileMenu name={user.name} email={user.email} />
          </div>
        </div>
      </aside>
      <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</div>
    </div>
  );
}
