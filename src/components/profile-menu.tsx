"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { LogOut, Moon, Palette, Sun, UserRound } from "lucide-react";
import { useTranslations } from "next-intl";
import { InitialsAvatar } from "@/components/initials-avatar";
import { signOutAction } from "@/features/auth/server/actions";
import { Link } from "@/i18n/navigation";
import {
  getDisplayMode,
  getPalette,
  setDisplayMode,
  setPalette,
  subscribeAppearance,
} from "@/lib/appearance";
import {
  PALETTE_IDS,
  PALETTE_MESSAGE_KEYS,
  PALETTE_SWATCHES,
  type PaletteId,
} from "@/lib/palettes";
import { cn } from "@/lib/utils";

function useAppearance() {
  return useSyncExternalStore(
    subscribeAppearance,
    () => `${getDisplayMode()}:${getPalette()}`,
    () => "light:classic",
  );
}

export function ProfileMenu({
  name,
  email,
}: {
  name: string;
  email: string;
}) {
  const t = useTranslations("Profile");
  const navT = useTranslations("Nav");
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const appearance = useAppearance();
  const [mode, palette] = appearance.split(":") as ["dark" | "light", PaletteId];

  useEffect(() => {
    if (!open) {
      return;
    }
    function onPointer(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((current) => !current)}
        className="flex w-full items-center gap-2 rounded-lg p-1 text-left hover:bg-muted"
      >
        <InitialsAvatar name={name} size="sm" />
        <span className="min-w-0 flex-1 truncate text-sm">{name}</span>
      </button>
      {open ? (
        <div
          id={menuId}
          role="menu"
          className="absolute top-full left-0 z-50 mt-2 w-72 rounded-xl border border-border bg-popover p-2 text-popover-foreground shadow-lg lg:top-auto lg:bottom-0 lg:left-full lg:mt-0 lg:ml-2"
        >
          <p className="truncate px-2 pt-1 text-sm font-medium">{name}</p>
          {email ? (
            <p className="mb-2 truncate px-2 text-xs text-muted-foreground">
              {email}
            </p>
          ) : (
            <div className="mb-2" />
          )}
          <Link
            href="/profile"
            role="menuitem"
            className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-muted"
            onClick={() => setOpen(false)}
          >
            <UserRound className="size-4" />
            {t("myProfile")}
          </Link>
          <div className="my-1 border-t border-border" />
          <p className="flex items-center gap-2 px-2 py-1 text-xs font-medium text-muted-foreground">
            {mode === "dark" ? (
              <Moon className="size-3.5" />
            ) : (
              <Sun className="size-3.5" />
            )}
            {t("displayMode")}
          </p>
          <div className="mb-1 grid grid-cols-2 gap-1 px-1">
            <button
              type="button"
              className={cn(
                "rounded-lg border px-2 py-1.5 text-sm",
                mode === "light"
                  ? "border-foreground bg-foreground text-background"
                  : "border-border hover:bg-muted",
              )}
              onClick={() => setDisplayMode("light")}
            >
              {navT("light")}
            </button>
            <button
              type="button"
              className={cn(
                "rounded-lg border px-2 py-1.5 text-sm",
                mode === "dark"
                  ? "border-foreground bg-foreground text-background"
                  : "border-border hover:bg-muted",
              )}
              onClick={() => setDisplayMode("dark")}
            >
              {navT("dark")}
            </button>
          </div>
          <p className="mt-1 flex items-center gap-2 px-2 py-1 text-xs font-medium text-muted-foreground">
            <Palette className="size-3.5" />
            {t("theme")}
          </p>
          <ul className="flex max-h-56 flex-col gap-0.5 overflow-y-auto">
            {PALETTE_IDS.map((id) => {
              const [a, b, c] = PALETTE_SWATCHES[id];
              const selected = palette === id;
              return (
                <li key={id}>
                  <button
                    type="button"
                    className={cn(
                      "flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-muted",
                      selected && "bg-muted font-medium",
                    )}
                    onClick={() => setPalette(id)}
                  >
                    <span className="flex size-5 overflow-hidden rounded-full border border-border">
                      <span className="h-full w-1/3" style={{ background: a }} />
                      <span className="h-full w-1/3" style={{ background: b }} />
                      <span className="h-full w-1/3" style={{ background: c }} />
                    </span>
                    {t(`palettes.${PALETTE_MESSAGE_KEYS[id]}`)}
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="my-1 border-t border-border" />
          <form action={signOutAction}>
            <button
              type="submit"
              className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-muted"
            >
              <LogOut className="size-4" />
              {navT("signOut")}
            </button>
          </form>
        </div>
      ) : null}
    </div>
  );
}
