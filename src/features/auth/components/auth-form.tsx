"use client";

import { useActionState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Field, inputClassName } from "@/components/field";
import { PasswordField } from "@/components/password-field";
import { Link } from "@/i18n/navigation";
import {
  loginAction,
  signUpAction,
  type AuthActionState,
} from "../server/actions";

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
        <Link href="/login" className="underline">
          {t("login")}
        </Link>
      </p>
    </form>
  );
}

export function LoginForm() {
  const t = useTranslations("Auth");
  const locale = useLocale();
  const [state, action, pending] = useActionState<AuthActionState, FormData>(
    loginAction,
    undefined,
  );

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="locale" value={locale} />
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
      <p className="text-sm text-muted-foreground">
        {t("noAccount")}{" "}
        <Link href="/signup" className="underline">
          {t("signUp")}
        </Link>
      </p>
    </form>
  );
}
