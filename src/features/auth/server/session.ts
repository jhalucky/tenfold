import { auth } from "@/auth";
import { redirect } from "@/i18n/navigation";
import type { PolicyUser } from "@/lib/permissions/can";

export type TenantUser = PolicyUser & {
  id: string;
  email: string;
  name: string;
};

export async function getTenantUser(): Promise<TenantUser | null> {
  const session = await auth();
  const user = session?.user;
  if (!user?.id || !user.organizationId || !user.role) {
    return null;
  }
  return {
    id: user.id,
    email: user.email ?? "",
    name: user.name ?? "",
    organizationId: user.organizationId,
    role: user.role,
  };
}

export async function requireTenantUser(locale: string): Promise<TenantUser> {
  const user = await getTenantUser();
  if (!user) {
    redirect({ href: "/login", locale });
    throw new Error("Unauthorized");
  }
  return user;
}
