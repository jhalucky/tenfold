"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Field, inputClassName } from "@/components/field";
import { getDeviceLocation } from "@/lib/geo";

export function LocationFields({
  defaultLat = "",
  defaultLng = "",
}: {
  defaultLat?: string;
  defaultLng?: string;
}) {
  const t = useTranslations("Location");
  const [lat, setLat] = useState(defaultLat);
  const [lng, setLng] = useState(defaultLng);
  const [locating, setLocating] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  async function fillFromDevice() {
    setLocating(true);
    setFailed(false);
    setMessage(null);
    try {
      const coords = await getDeviceLocation();
      setLat(coords.lat);
      setLng(coords.lng);
      setMessage(t("filled"));
    } catch (error) {
      setFailed(true);
      setMessage(
        error instanceof Error && error.message === "unsupported"
          ? t("unsupported")
          : error instanceof Error && error.message === "denied"
            ? t("denied")
            : t("failed"),
      );
    } finally {
      setLocating(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label={t("lat")} htmlFor="lat">
          <input
            id="lat"
            name="lat"
            type="number"
            step="0.000001"
            required
            value={lat}
            onChange={(event) => setLat(event.target.value)}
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
            value={lng}
            onChange={(event) => setLng(event.target.value)}
            className={inputClassName}
          />
        </Field>
      </div>
      <Button
        type="button"
        variant="outline"
        disabled={locating}
        onClick={() => void fillFromDevice()}
      >
        {locating ? t("locating") : t("useMine")}
      </Button>
      {message ? (
        <p className={failed ? "text-sm text-destructive" : "text-sm text-muted-foreground"}>
          {message}
        </p>
      ) : null}
    </div>
  );
}
