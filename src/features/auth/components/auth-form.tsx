"use client";

import { useActionState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Field, inputClassName } from "@/components/field";
import { PasswordField } from "@/components/password-field";
import { Link } from "@/i18n/navigation";
import {
  forgotPasswordAction,
  loginAction,
  resetPasswordAction,
  signUpAction,
  type AuthActionState,
} from "../server/actions";
import type { LoginPortal } from "../schema/auth";

export function SignUpForm() {
  const t = useTranslations("Auth");
  const locale = useLocale();
  const [state, action, pending] = useActionState<AuthActionState, FormData>(
    signUpAction,
    undefined,
  );

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="locale" value={locale} />
      <Field label={t("name")} htmlFor="name">
        <input id="name" name="name" required className={inputClassName} />
      </Field>
      <Field label={t("organizationName")} htmlFor="organizationName">
        <input
          id="organizationName"
          name="organizationName"
          required
          className={inputClassName}
        />
      </Field>
      <Field label={t("logo")} htmlFor="logo">
        <input
          id="logo"
          name="logo"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="text-sm"
        />
        <p className="text-sm text-muted-foreground">{t("logoHint")}</p>
      </Field>
      <Field label={t("teams")} htmlFor="teams">
        <input
          id="teams"
          name="teams"
          placeholder={t("teamsPlaceholder")}
          className={inputClassName}
        />
        <p className="text-sm text-muted-foreground">{t("teamsHint")}</p>
      </Field>
      <Field label={t("email")} htmlFor="email">
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          className={inputClassName}
        />
      </Field>
      <PasswordField
        label={t("password")}
        autoComplete="new-password"
      />
      {state?.error ? (
        <p className="text-sm text-destructive">{state.error}</p>
      ) : null}
      <Button type="submit" disabled={pending}>
        {t("signUp")}
      </Button>
      <p className="text-sm text-muted-foreground">
        {t("hasAccount")}{" "}
        <Link href="/login/organization" className="underline">
          {t("orgLogin")}
        </Link>
      </p>
    </form>
  );
}

export function LoginForm({ portal }: { portal: LoginPortal }) {
  const t = useTranslations("Auth");
  const locale = useLocale();
  const [state, action, pending] = useActionState<AuthActionState, FormData>(
    loginAction,
    undefined,
  );
  const otherHref =
    portal === "organization" ? "/login/employee" : "/login/organization";

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="portal" value={portal} />
      <Field label={t("email")} htmlFor="email">
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          className={inputClassName}
        />
      </Field>
      <PasswordField
        label={t("password")}
        autoComplete="current-password"
        minLength={1}
      />
      {state?.error ? (
        <p className="text-sm text-destructive">{state.error}</p>
      ) : null}
      <Button type="submit" disabled={pending}>
        {t("login")}
      </Button>
      <p className="text-sm">
        <Link
          href={`/forgot-password?portal=${portal}`}
          className="underline"
        >
          {t("forgotPassword")}
        </Link>
      </p>
      <p className="text-sm text-muted-foreground">
        {portal === "organization" ? t("noAccount") : t("noEmployeeAccount")}{" "}
        {portal === "organization" ? (
          <Link href="/signup" className="underline">
            {t("signUp")}
          </Link>
        ) : (
          <span>{t("askHr")}</span>
        )}
      </p>
      <p className="text-sm text-muted-foreground">
        <Link href={otherHref} className="underline">
          {portal === "organization" ? t("employeeLogin") : t("orgLogin")}
        </Link>
      </p>
    </form>
  );
}

export function ForgotPasswordForm({ portal }: { portal: LoginPortal }) {
  const t = useTranslations("Auth");
  const locale = useLocale();
  const [state, action, pending] = useActionState<AuthActionState, FormData>(
    forgotPasswordAction,
    undefined,
  );

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="portal" value={portal} />
      <Field label={t("email")} htmlFor="email">
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          className={inputClassName}
        />
      </Field>
      {state?.error ? (
        <p className="text-sm text-destructive">{state.error}</p>
      ) : null}
      {state?.success ? (
        <p className="text-sm text-muted-foreground">{t("forgotSent")}</p>
      ) : null}
      <Button type="submit" disabled={pending}>
        {t("sendReset")}
      </Button>
      <p className="text-sm text-muted-foreground">
        <Link href={`/login/${portal}`} className="underline">
          {t("backToLogin")}
        </Link>
      </p>
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const t = useTranslations("Auth");
  const [state, action, pending] = useActionState<AuthActionState, FormData>(
    resetPasswordAction,
    undefined,
  );

  if (state?.success === "organization" || state?.success === "employee") {
    return (
      <p className="text-sm">
        {t("resetDone")}{" "}
        <Link href={`/login/${state.success}`} className="underline">
          {t("login")}
        </Link>
      </p>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="token" value={token} />
      <PasswordField
        label={t("newPassword")}
        autoComplete="new-password"
      />
      {state?.error ? (
        <p className="text-sm text-destructive">{state.error}</p>
      ) : null}
      <Button type="submit" disabled={pending}>
        {t("savePassword")}
      </Button>
    </form>
  );
}
