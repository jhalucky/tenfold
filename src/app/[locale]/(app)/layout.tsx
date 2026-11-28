import type { ReactNode } from "react";
import { AppNav } from "@/components/app-nav";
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

  return (
    <>
      <AppNav user={user} />
      <div className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">{children}</div>
    </>
  );
}
