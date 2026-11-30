"use client";

import { useActionState, useEffect } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Field, inputClassName } from "@/components/field";
import type { ActionState } from "@/lib/form";
import { createShiftAction, updateShiftAction } from "../server/actions";

const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6] as const;

export function ShiftForm({
  shift,
}: {
  shift?: {
    id: string;
    name: string;
    startTime: string;
    endTime: string;
    breakMinutes: string;
    lateGraceMinutes: string;
    overtimeMultiplier: string;
    offDayCountsAsOvertime: boolean;
    weekOffWeekdays: number[];
  };
}) {
  const t = useTranslations("Shifts");
  const locale = useLocale();
  const router = useRouter();
  const action = shift ? updateShiftAction : createShiftAction;
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    action,
    undefined,
  );

  useEffect(() => {
    if (state?.success) {
      router.push("/shifts");
    }
  }, [state, router]);

  const weekOff = new Set(shift?.weekOffWeekdays ?? [0]);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {shift ? <input type="hidden" name="id" value={shift.id} /> : null}
      <Field label={t("name")} htmlFor="name">
        <input
          id="name"
          name="name"
          required
          defaultValue={shift?.name}
          className={inputClassName}
        />
      </Field>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label={t("startTime")} htmlFor="startTime">
          <input
            id="startTime"
            name="startTime"
            type="time"
            required
            defaultValue={shift?.startTime ?? "09:00"}
            className={inputClassName}
          />
        </Field>
        <Field label={t("endTime")} htmlFor="endTime">
          <input
            id="endTime"
            name="endTime"
            type="time"
            required
            defaultValue={shift?.endTime ?? "18:00"}
            className={inputClassName}
          />
        </Field>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label={t("breakMinutes")} htmlFor="breakMinutes">
          <input
            id="breakMinutes"
            name="breakMinutes"
            type="number"
            min={0}
            max={720}
            required
            defaultValue={shift?.breakMinutes ?? "60"}
            className={inputClassName}
          />
        </Field>
        <Field label={t("lateGrace")} htmlFor="lateGraceMinutes">
          <input
            id="lateGraceMinutes"
            name="lateGraceMinutes"
            type="number"
            min={0}
            max={180}
            required
            defaultValue={shift?.lateGraceMinutes ?? "10"}
            className={inputClassName}
          />
        </Field>
      </div>
      <Field label={t("overtimeMultiplier")} htmlFor="overtimeMultiplier">
        <input
          id="overtimeMultiplier"
          name="overtimeMultiplier"
          inputMode="decimal"
          placeholder="1.5"
          defaultValue={shift?.overtimeMultiplier}
          className={inputClassName}
        />
        <p className="text-sm text-muted-foreground">{t("overtimeHint")}</p>
      </Field>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          name="offDayCountsAsOvertime"
          defaultChecked={shift?.offDayCountsAsOvertime ?? true}
        />
        {t("offDayOt")}
      </label>
      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-medium">{t("weekOffs")}</legend>
        <p className="text-sm text-muted-foreground">{t("weekOffHint")}</p>
        <div className="flex flex-wrap gap-3">
          {WEEKDAYS.map((day) => (
            <label key={day} className="flex items-center gap-1.5 text-sm">
              <input
                type="checkbox"
                name="weekOffWeekdays"
                value={day}
                defaultChecked={weekOff.has(day)}
              />
              {new Intl.DateTimeFormat(locale, { weekday: "short" }).format(
                new Date(Date.UTC(2026, 0, 4 + day)),
              )}
            </label>
          ))}
        </div>
      </fieldset>
      {state?.error ? (
        <p className="text-sm text-destructive">{state.error}</p>
      ) : null}
      <Button type="submit" disabled={pending}>
        {shift ? t("save") : t("create")}
      </Button>
    </form>
  );
}
