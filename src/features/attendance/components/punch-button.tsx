"use client";

import { useActionState, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { getDeviceLocation } from "@/lib/geo";
import { webPunchAction, type PunchActionState } from "../server/actions";

export function PunchButton({ nextType }: { nextType: "IN" | "OUT" }) {
  const t = useTranslations("Attendance");
  const locT = useTranslations("Location");
  const [state, action, pending] = useActionState<PunchActionState, FormData>(
    webPunchAction,
    undefined,
  );
  const [locating, setLocating] = useState(false);
  const [locationNote, setLocationNote] = useState<string | null>(null);

  async function submit(formData: FormData) {
    setLocating(true);
    setLocationNote(locT("locating"));
    try {
      const coords = await getDeviceLocation();
      formData.set("lat", coords.lat);
      formData.set("lng", coords.lng);
      setLocationNote(locT("filled"));
    } catch {
      setLocationNote(locT("punchWithout"));
    } finally {
      setLocating(false);
    }
    action(formData);
  }

  return (
    <form action={submit} className="flex flex-col gap-2">
      <Button type="submit" disabled={pending || locating} size="lg" className="h-11 w-full">
        {locating
          ? locT("locating")
          : nextType === "IN"
            ? t("punchIn")
            : t("punchOut")}
      </Button>
      {locationNote ? (
        <p className="text-sm text-muted-foreground">{locationNote}</p>
      ) : null}
      {state?.error ? (
        <p className="text-sm text-destructive">{state.error}</p>
      ) : null}
    </form>
  );
}
