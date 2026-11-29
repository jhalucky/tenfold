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
      <aside className="overflow-visible border-b border-border bg-sidebar lg:sticky lg:top-0 lg:h-svh lg:w-60 lg:shrink-0 lg:border-r lg:border-b-0">
        <div className="flex h-full flex-col gap-6 overflow-visible px-4 py-5">
          <BrandLogo className="h-9" />
          <NavLinks items={items} />
          <div className="mt-auto">
            <ProfileMenu name={user.name} email={user.email} />
          </div>
        </div>
      </aside>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <div className="flex items-center justify-end px-6 pt-6 lg:px-10">
          {organization?.logoPath ? (
            <img
              src={organization.logoPath}
              alt={organization.name}
              className="h-10 w-auto max-w-40 object-contain"
            />
          ) : null}
        </div>
        <div className="w-full flex-1 px-6 pb-10 pt-4 lg:px-10 lg:pt-6">
          {children}
        </div>
      </div>
    </div>
  );
}
