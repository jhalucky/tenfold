import { getTranslations } from "next-intl/server";
import { InitialsAvatar } from "@/components/initials-avatar";
import { requireTenantUser } from "@/features/auth/server/session";
import { getTenantDb } from "@/lib/db";

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const user = await requireTenantUser(locale);
  const t = await getTranslations("Profile");
  const db = getTenantDb(user.organizationId);
  const [organization, employee] = await Promise.all([
    db.organization.findCurrent(),
    db.employee.findFirst({
      where: { userId: user.id, deletedAt: null },
    }),
  ]);
  const team = employee?.teamId
    ? await db.team.findFirst({ where: { id: employee.teamId } })
    : null;

  return (
    <main className="mx-auto flex w-full max-w-lg flex-col gap-6">
      <div className="flex items-center gap-4">
        <InitialsAvatar name={user.name} size="lg" />
        <div>
          <h1 className="text-2xl font-medium">{t("myProfile")}</h1>
          <p className="text-sm text-muted-foreground">{user.email}</p>
        </div>
      </div>
      <dl className="grid grid-cols-1 gap-3 rounded-xl border border-border p-4 text-sm">
        <Row label={t("name")} value={user.name} />
        <Row label={t("email")} value={user.email} />
        <Row label={t("role")} value={user.role} />
        <Row label={t("organization")} value={organization?.name ?? "—"} />
        {employee ? (
          <>
            <Row label={t("employeeCode")} value={employee.employeeCode} />
            <Row label={t("team")} value={team?.name ?? t("noTeam")} />
          </>
        ) : null}
      </dl>
    </main>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-border pb-3 last:border-b-0 last:pb-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
}
