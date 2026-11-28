import type { ReactNode } from "react";

export const inputClassName =
  "h-10 w-full rounded-lg border border-input bg-background px-3 text-base";

export const textareaClassName =
  "min-h-24 w-full rounded-lg border border-input bg-background px-3 py-2 text-base";

export function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1 text-start">
      <label htmlFor={htmlFor} className="text-sm font-medium text-foreground">
        {label}
      </label>
      {children}
    </div>
  );
}
