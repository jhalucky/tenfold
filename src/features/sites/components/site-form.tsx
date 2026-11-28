"use client";

import { useActionState } from "react";
import { useRouter } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Field, inputClassName, textareaClassName } from "@/components/field";
import type { ActionState } from "@/lib/form";
import { createSiteAction, updateSiteAction } from "../server/actions";

type SiteValues = {
  id?: string;
  name: string;
  address: string;
  lat: string;
  lng: string;
  geofenceRadiusM: string;
  timezone: string;
};

export function SiteForm({ site }: { site?: SiteValues }) {
  const t = useTranslations("Sites");
  const router = useRouter();
  const action = site ? updateSiteAction : createSiteAction;
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    action,
    undefined,
  );

  useEffect(() => {
    if (state?.success) {
      router.push("/sites");
    }
  }, [state, router]);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {site ? <input type="hidden" name="id" value={site.id} /> : null}
      <Field label={t("name")} htmlFor="name">
        <input
          id="name"
          name="name"
          required
          defaultValue={site?.name}
          className={inputClassName}
        />
      </Field>
      <Field label={t("address")} htmlFor="address">
        <textarea
          id="address"
          name="address"
          required
          defaultValue={site?.address}
          className={textareaClassName}
        />
      </Field>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label={t("lat")} htmlFor="lat">
          <input
            id="lat"
            name="lat"
            type="number"
            step="0.000001"
            required
            defaultValue={site?.lat}
            className={inputClassName}
          />
        </Field>
        <Field label={t("lng")} htmlFor="lng">
          <input
            id="lng"
            name="lng"
            type="number"
            step="0.000001"
            required
            defaultValue={site?.lng}
            className={inputClassName}
          />
        </Field>
      </div>
      <p className="text-sm text-muted-foreground">{t("mapDeferred")}</p>
      <Field label={t("geofenceRadiusM")} htmlFor="geofenceRadiusM">
        <input
          id="geofenceRadiusM"
          name="geofenceRadiusM"
          type="number"
          min={10}
          required
          defaultValue={site?.geofenceRadiusM ?? "100"}
          className={inputClassName}
        />
      </Field>
      <Field label={t("timezone")} htmlFor="timezone">
        <input
          id="timezone"
          name="timezone"
          defaultValue={site?.timezone}
          placeholder="Asia/Kolkata"
          className={inputClassName}
        />
      </Field>
      {state?.error ? (
        <p className="text-sm text-destructive">{state.error}</p>
      ) : null}
      <Button type="submit" disabled={pending}>
        {site ? t("save") : t("create")}
      </Button>
    </form>
  );
}
