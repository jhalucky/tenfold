"use client";

import { useActionState, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { inputClassName } from "@/components/field";
import { issuePasswordResetAction, type IssueResetState } from "../server/actions";

export function IssueResetForm({ employeeId }: { employeeId: string }) {
  const t = useTranslations("Auth");
  const locale = useLocale();
  const [state, action, pending] = useActionState<IssueResetState, FormData>(
    issuePasswordResetAction,
    undefined,
  );
  const [copied, setCopied] = useState(false);

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">{t("issueResetHint")}</p>
      <form action={action}>
        <input type="hidden" name="employeeId" value={employeeId} />
        <input type="hidden" name="locale" value={locale} />
        {state?.error ? (
          <p className="mb-2 text-sm text-destructive">{state.error}</p>
        ) : null}
        <Button type="submit" variant="outline" disabled={pending}>
          {t("issueReset")}
        </Button>
      </form>
      {state?.url ? (
        <div className="flex flex-col gap-2 rounded-xl border border-border p-4">
          <p className="text-sm">{t("issueResetCopy")}</p>
          <input
            readOnly
            value={state.url}
            className={inputClassName}
            onFocus={(event) => event.currentTarget.select()}
          />
          <Button
            type="button"
            variant="outline"
            onClick={async () => {
              await navigator.clipboard.writeText(state.url ?? "");
              setCopied(true);
            }}
          >
            {copied ? t("copied") : t("copy")}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
