import { getTranslations } from "next-intl/server";
import { BrandLogo } from "@/components/brand-logo";
import { ResetPasswordForm } from "@/features/auth/components/auth-form";
import { getPasswordResetPreview } from "@/features/auth/server/password-reset";
import { Link } from "@/i18n/navigation";

export default async function ResetPasswordPage({
  params,
}: {
  params: Promise<{ locale: string; token: string }>;
}) {
  const { token } = await params;
  const preview = await getPasswordResetPreview(token);
  const t = await getTranslations("Auth");

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-4 py-12">
      <BrandLogo className="h-10" />
      <h1 className="text-2xl font-medium">{t("resetTitle")}</h1>
      {preview.status === "pending" ? (
        <ResetPasswordForm token={token} />
      ) : (
        <>
          <p className="text-sm text-muted-foreground">{t("resetInvalid")}</p>
          <Link href="/login" className="text-sm underline">
            {t("backToLogin")}
          </Link>
        </>
      )}
    </main>
  );
}
