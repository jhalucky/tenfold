"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { webPunchAction, type PunchActionState } from "../server/actions";

export function PunchButton({ nextType }: { nextType: "IN" | "OUT" }) {
  const t = useTranslations("Attendance");
  const [state, action, pending] = useActionState<PunchActionState, FormData>(
    webPunchAction,
    undefined,
  );

  return (
    <form action={action} className="flex flex-col gap-2">
      <Button type="submit" disabled={pending} size="lg">
        {nextType === "IN" ? t("punchIn") : t("punchOut")}
      </Button>
      {state?.error ? (
        <p className="text-sm text-destructive">{state.error}</p>
      ) : null}
    </form>
  );
}
