import { getTranslations } from "next-intl/server";
import { BrandLogo } from "@/components/brand-logo";
import { AcceptInviteForm } from "@/features/invites/components/accept-form";
import { getInvitePreview } from "@/features/invites/server/invite-service";
import { Link } from "@/i18n/navigation";

export default async function InvitePage({
  params,
}: {
  params: Promise<{ locale: string; token: string }>;
}) {
  const { token } = await params;
  const preview = await getInvitePreview(token);
  const t = await getTranslations("Invites");

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-4 py-12">
      <BrandLogo className="h-10" />
      <h1 className="text-2xl font-medium">{t("acceptTitle")}</h1>
      {preview.status === "pending" ? (
        <>
          <p className="text-sm text-muted-foreground">
            {t("acceptHint", { org: preview.organizationName })}
          </p>
          <AcceptInviteForm
            token={token}
            name={preview.employeeName}
            email={preview.email}
            phone={preview.phone}
          />
        </>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            {preview.status === "expired"
              ? t("expired")
              : preview.status === "accepted"
                ? t("alreadyAccepted")
                : t("invalid")}
          </p>
          <Link href="/login" className="text-sm underline">
            {t("goLogin")}
          </Link>
        </>
      )}
    </main>
  );
}
