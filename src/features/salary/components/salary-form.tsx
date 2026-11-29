"use client";

import { useActionState, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Field, inputClassName } from "@/components/field";
import type { ActionState } from "@/lib/form";
import { paiseToRupeesInput } from "@/lib/money/paise";
import { saveSalaryStructureAction } from "../server/actions";

type Line = {
  kind: "EARNING" | "DEDUCTION";
  name: string;
  amount: string;
};

export function SalaryForm({
  employeeId,
  currency,
  current,
}: {
  employeeId: string;
  currency: string;
  current?: {
    effectiveFrom: string;
    expectedHoursPerMonth: string;
    lines: Line[];
  };
}) {
  const t = useTranslations("Salary");
  const [state, action, pending] = useActionState<ActionState, FormData>(
    saveSalaryStructureAction,
    undefined,
  );
  const [lines, setLines] = useState<Line[]>(
    current?.lines.length
      ? current.lines
      : [
          { kind: "EARNING", name: "Basic", amount: "" },
          { kind: "EARNING", name: "HRA", amount: "" },
        ],
  );

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="employeeId" value={employeeId} />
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
      <Field label={t("expectedHours")} htmlFor="expectedHoursPerMonth">
        <input
          id="expectedHoursPerMonth"
          name="expectedHoursPerMonth"
          type="number"
          min={1}
          max={744}
          step="1"
          defaultValue={current?.expectedHoursPerMonth}
          placeholder="160"
          className={inputClassName}
        />
        <p className="text-sm text-muted-foreground">{t("expectedHoursHint")}</p>
      </Field>
      <p className="text-sm text-muted-foreground">{t("currencyHint", { currency })}</p>
      {lines.map((line, index) => (
        <div key={`${line.name}-${index}`} className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <select
            name={`kind_${index}`}
            defaultValue={line.kind}
            className={inputClassName}
          >
            <option value="EARNING">{t("earning")}</option>
            <option value="DEDUCTION">{t("deduction")}</option>
          </select>
          <input
            name={`name_${index}`}
            defaultValue={line.name}
            placeholder={t("lineName")}
            className={inputClassName}
          />
          <input
            name={`amount_${index}`}
            defaultValue={line.amount}
            inputMode="decimal"
            placeholder="25000"
            className={inputClassName}
          />
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        onClick={() =>
          setLines((currentLines) => [
            ...currentLines,
            { kind: "EARNING", name: "", amount: "" },
          ])
        }
      >
        {t("addLine")}
      </Button>
      {state?.error ? (
        <p className="text-sm text-destructive">{state.error}</p>
      ) : null}
      {state?.success ? (
        <p className="text-sm text-muted-foreground">{t("saved")}</p>
      ) : null}
      <Button type="submit" disabled={pending}>
        {t("save")}
      </Button>
    </form>
  );
}

export function linesFromStructure(structure: {
  components: Array<{ kind: "EARNING" | "DEDUCTION"; name: string; monthlyPaise: number }>;
}): Line[] {
  return structure.components.map((component) => ({
    kind: component.kind,
    name: component.name,
    amount: paiseToRupeesInput(component.monthlyPaise),
  }));
}
