"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { importEmployeesAction, type ImportActionState } from "../server/actions";

export function ImportForm() {
  const t = useTranslations("Employees");
  const [state, action, pending] = useActionState<ImportActionState, FormData>(
    importEmployeesAction,
    undefined,
  );

  return (
    <form action={action} className="flex flex-col gap-3 rounded-lg border border-border p-4">
      <h2 className="text-base font-medium">{t("importTitle")}</h2>
      <p className="text-sm text-muted-foreground">{t("importHint")}</p>
      <input name="file" type="file" accept=".csv,text/csv" required className="text-sm" />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending}>
          {t("import")}
        </Button>
        {/* File download, not App Router navigation. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a
          href="/api/employees/template"
          className="inline-flex h-8 items-center text-sm underline"
        >
          {t("downloadTemplate")}
        </a>
      </div>
      {state?.error ? (
        <p className="text-sm text-destructive">{state.error}</p>
      ) : null}
      {state?.imported ? (
        <p className="text-sm text-foreground">{t("imported", { count: state.imported })}</p>
      ) : null}
      {state?.errorCsv ? (
        <a
          href={`data:text/csv;charset=utf-8,${encodeURIComponent(state.errorCsv)}`}
          download="employee-import-errors.csv"
          className="text-sm underline"
        >
          {t("downloadErrors")}
        </a>
      ) : null}
    </form>
  );
}
