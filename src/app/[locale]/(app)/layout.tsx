import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { requireTenantUser } from "@/features/auth/server/session";

export default async function AppLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const user = await requireTenantUser(locale);

  return <AppShell user={user}>{children}</AppShell>;
}
