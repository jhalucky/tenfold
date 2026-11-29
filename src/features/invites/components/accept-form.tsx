"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Field, inputClassName } from "@/components/field";
import { acceptInviteAction, type AcceptInviteState } from "../server/actions";

export function AcceptInviteForm({
  token,
  name,
  email,
  phone,
}: {
  token: string;
  name: string;
  email: string;
  phone: string;
}) {
  const t = useTranslations("Invites");
  const [state, action, pending] = useActionState<AcceptInviteState, FormData>(
    acceptInviteAction,
    undefined,
  );

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="token" value={token} />
      <Field label={t("name")} htmlFor="name">
        <input
          id="name"
          name="name"
          required
          defaultValue={name}
          className={inputClassName}
        />
      </Field>
      <Field label={t("phone")} htmlFor="phone">
        <input
          id="phone"
          name="phone"
          required
          minLength={8}
          defaultValue={phone}
          className={inputClassName}
        />
      </Field>
      <Field label={t("email")} htmlFor="email">
        <input
          id="email"
          name="email"
          type="email"
          readOnly
          value={email}
          className={inputClassName}
        />
      </Field>
      <Field label={t("password")} htmlFor="password">
        <input
          id="password"
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          className={inputClassName}
        />
      </Field>
      {state?.error ? (
        <p className="text-sm text-destructive">{state.error}</p>
      ) : null}
      <Button type="submit" disabled={pending}>
        {t("join")}
      </Button>
    </form>
  );
}
