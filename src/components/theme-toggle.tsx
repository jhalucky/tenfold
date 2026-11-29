"use client";

import { useCallback, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { buttonVariants } from "@/components/ui/button";
import {
  getDisplayMode,
  setDisplayMode,
  subscribeAppearance,
} from "@/lib/appearance";
import { cn } from "@/lib/utils";

function getSnapshot() {
  return getDisplayMode() === "dark";
}

function getServerSnapshot() {
  return false;
}

export function ThemeToggle() {
  const t = useTranslations("Nav");
  const dark = useSyncExternalStore(
    subscribeAppearance,
    getSnapshot,
    getServerSnapshot,
  );

  const toggle = useCallback(() => {
    setDisplayMode(dark ? "light" : "dark");
  }, [dark]);

  return (
    <button
      type="button"
      onClick={toggle}
      className={cn(buttonVariants({ variant: "outline" }), "text-sm")}
    >
      {dark ? t("light") : t("dark")}
    </button>
  );
}
