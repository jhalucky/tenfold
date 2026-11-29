"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Field, inputClassName } from "@/components/field";
import { addHolidayAction, type HolidayActionState } from "../server/actions";

export function HolidayForm() {
  const t = useTranslations("Holidays");
  const [state, action, pending] = useActionState<HolidayActionState, FormData>(
    addHolidayAction,
    undefined,
  );

  return (
    <form action={action} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <Field label={t("date")} htmlFor="date">
        <input id="date" name="date" type="date" required className={inputClassName} />
      </Field>
      <Field label={t("name")} htmlFor="name">
        <input id="name" name="name" required className={inputClassName} />
      </Field>
      <div className="flex items-end">
        <Button type="submit" disabled={pending}>
          {t("add")}
        </Button>
      </div>
      {state?.error ? (
        <p className="text-sm text-destructive sm:col-span-3">{state.error}</p>
      ) : null}
    </form>
  );
}
