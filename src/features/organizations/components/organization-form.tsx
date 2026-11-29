"use client";

import { useActionState, useEffect } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Field, inputClassName, textareaClassName } from "@/components/field";
import type { ActionState } from "@/lib/form";
import { updateOrganizationAction } from "../server/actions";

export type OrganizationFormValues = {
  name: string;
  countryCode: string;
  currency: string;
  timezone: string;
  locale: string;
  logoPath?: string | null;
  teams: string;
};

export function OrganizationForm({
  organization,
  submitLabel,
  onSuccess,
}: {
  organization: OrganizationFormValues;
  submitLabel: string;
  onSuccess?: () => void;
}) {
  const t = useTranslations("Organization");
  const [state, action, pending] = useActionState<ActionState, FormData>(
    updateOrganizationAction,
    undefined,
  );

  useEffect(() => {
    if (state?.success) {
      onSuccess?.();
    }
  }, [state, onSuccess]);

  return (
    <form action={action} className="flex flex-col gap-4">
      <Field label={t("name")} htmlFor="name">
        <input
          id="name"
          name="name"
          required
          defaultValue={organization.name}
          className={inputClassName}
        />
      </Field>
      <Field label={t("logo")} htmlFor="logo">
        {organization.logoPath ? (
          <img
            src={organization.logoPath}
            alt=""
            className="mb-2 h-14 w-14 rounded-lg border border-border object-cover"
          />
        ) : null}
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
        <textarea
          id="teams"
          name="teams"
          defaultValue={organization.teams}
          placeholder={t("teamsPlaceholder")}
          className={textareaClassName}
        />
        <p className="text-sm text-muted-foreground">{t("teamsHint")}</p>
      </Field>
      <Field label={t("country")} htmlFor="countryCode">
        <select
          id="countryCode"
          name="countryCode"
          defaultValue={organization.countryCode}
          className={inputClassName}
        >
          <option value="IN">IN</option>
        </select>
      </Field>
      <Field label={t("currency")} htmlFor="currency">
        <input
          id="currency"
          name="currency"
          required
          defaultValue={organization.currency}
          className={inputClassName}
        />
      </Field>
      <Field label={t("timezone")} htmlFor="timezone">
        <select
          id="timezone"
          name="timezone"
          required
          defaultValue={organization.timezone}
          className={inputClassName}
        >
          <option value="Asia/Kolkata">India (Asia/Kolkata)</option>
          <option value="UTC">UTC</option>
          <option value="Asia/Dubai">Asia/Dubai</option>
          <option value="Asia/Singapore">Asia/Singapore</option>
        </select>
      </Field>
      <Field label={t("locale")} htmlFor="locale">
        <select
          id="locale"
          name="locale"
          defaultValue={organization.locale}
          className={inputClassName}
        >
          <option value="en">English</option>
          <option value="hi">हिन्दी</option>
        </select>
      </Field>
      {state?.error ? (
        <p className="text-sm text-destructive">{state.error}</p>
      ) : null}
      {state?.success ? (
        <p className="text-sm text-muted-foreground">{t("saved")}</p>
      ) : null}
      <Button type="submit" disabled={pending}>
        {submitLabel}
      </Button>
    </form>
  );
}
