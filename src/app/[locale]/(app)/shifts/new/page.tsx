import { getTranslations } from "next-intl/server";
import { requireTenantUser } from "@/features/auth/server/session";
import { ShiftForm } from "@/features/shifts/components/shift-form";
import { assertCan } from "@/lib/permissions/can";

export default async function NewShiftPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const user = await requireTenantUser(locale);
  assertCan(user, "shift:manage", { organizationId: user.organizationId });
  const t = await getTranslations("Shifts");
  return (
    <main className="mx-auto flex w-full max-w-lg flex-col gap-6">
      <h1 className="text-2xl font-medium">{t("add")}</h1>
      <ShiftForm />
    </main>
  );
}
