"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useTranslations } from "next-intl";
import { Field, inputClassName } from "@/components/field";
import { cn } from "@/lib/utils";

export function PasswordField({
  id = "password",
  name = "password",
  label,
  autoComplete,
  required = true,
  minLength = 8,
}: {
  id?: string;
  name?: string;
  label: string;
  autoComplete?: string;
  required?: boolean;
  minLength?: number;
}) {
  const t = useTranslations("Auth");
  const [visible, setVisible] = useState(false);

  return (
    <Field label={label} htmlFor={id}>
      <div className="relative">
        <input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          required={required}
          minLength={minLength}
          autoComplete={autoComplete}
          className={cn(inputClassName, "pr-11")}
        />
        <button
          type="button"
          className="absolute top-1/2 right-2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:text-foreground"
          aria-label={visible ? t("hidePassword") : t("showPassword")}
          onClick={() => setVisible((current) => !current)}
        >
          {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
    </Field>
  );
}
