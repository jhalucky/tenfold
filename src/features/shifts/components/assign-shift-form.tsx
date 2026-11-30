"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Field, inputClassName } from "@/components/field";
import type { ActionState } from "@/lib/form";
import { assignShiftAction } from "../server/actions";

export function AssignShiftForm({
  employeeId,
  shifts,
  current,
}: {
  employeeId: string;
  shifts: Array<{ id: string; name: string }>;
  current?: { shiftId: string; effectiveFrom: string; shiftName: string };
}) {
  const t = useTranslations("Shifts");
  const [state, action, pending] = useActionState<ActionState, FormData>(
    assignShiftAction,
    undefined,
  );

  if (shifts.length === 0) {
    return <p className="text-sm text-muted-foreground">{t("noneYet")}</p>;
  }

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="employeeId" value={employeeId} />
      {current ? (
        <p className="text-sm">
          {t("current", { name: current.shiftName, from: current.effectiveFrom })}
        </p>
      ) : (
        <p className="text-sm text-muted-foreground">{t("noAssignment")}</p>
      )}
      <Field label={t("name")} htmlFor="shiftId">
        <select
          id="shiftId"
          name="shiftId"
          required
          defaultValue={current?.shiftId ?? shifts[0]?.id}
          className={inputClassName}
        >
          {shifts.map((shift) => (
            <option key={shift.id} value={shift.id}>
              {shift.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label={t("effectiveFrom")} htmlFor="effectiveFrom">
        <input
          id="effectiveFrom"
          name="effectiveFrom"
          type="date"
          required
          defaultValue={current?.effectiveFrom}
          className={inputClassName}
        />
      </Field>
      {state?.error ? (
        <p className="text-sm text-destructive">{state.error}</p>
      ) : null}
      {state?.success ? (
        <p className="text-sm text-muted-foreground">{t("assigned")}</p>
      ) : null}
      <Button type="submit" disabled={pending}>
        {t("assign")}
      </Button>
    </form>
  );
}
