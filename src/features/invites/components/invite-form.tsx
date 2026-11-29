"use client";

import { useActionState, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Field, inputClassName } from "@/components/field";
import { sendInviteAction, type SendInviteState } from "../server/actions";
import type { InviteRole } from "../schema/invite";

type SiteOption = { id: string; name: string };

export function InviteForm({
  employeeId,
  email,
  roles,
  sites,
  alreadyHasLogin = false,
  pendingUntil = null,
}: {
  employeeId?: string;
  email?: string | null;
  roles: InviteRole[];
  sites?: SiteOption[];
  alreadyHasLogin?: boolean;
  pendingUntil?: string | null;
}) {
  const t = useTranslations("Invites");
  const [state, action, pending] = useActionState<SendInviteState, FormData>(
    sendInviteAction,
    undefined,
  );
  const [copied, setCopied] = useState(false);

  if (alreadyHasLogin) {
    return <p className="text-sm text-muted-foreground">{t("alreadyHasLogin")}</p>;
  }

  if (roles.length === 0) {
    return null;
  }

  return (
    <section className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">{t("hint")}</p>
      {pendingUntil && !state?.url ? (
        <p className="text-sm">{t("pendingUntil", { date: pendingUntil })}</p>
      ) : null}
      <form action={action} className="flex flex-col gap-3">
        {employeeId ? (
          <input type="hidden" name="employeeId" value={employeeId} />
        ) : null}
        <Field label={t("email")} htmlFor="invite-email">
          <input
            id="invite-email"
            name="email"
            type="email"
            required
            defaultValue={email ?? ""}
            className={inputClassName}
          />
        </Field>
        <Field label={t("roleLabel")} htmlFor="invite-role">
          <select
            id="invite-role"
            name="role"
            defaultValue="WORKER"
            className={inputClassName}
          >
            {roles.map((role) => (
              <option key={role} value={role}>
                {t(`role.${role}`)}
              </option>
            ))}
          </select>
        </Field>
        {!employeeId && sites ? (
          <>
            <Field label={t("site")} htmlFor="invite-site">
              <select
                id="invite-site"
                name="siteId"
                required
                className={inputClassName}
              >
                <option value="">{t("selectSite")}</option>
                {sites.map((site) => (
                  <option key={site.id} value={site.id}>
                    {site.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t("designation")} htmlFor="invite-designation">
              <input
                id="invite-designation"
                name="designation"
                placeholder={t("designationPlaceholder")}
                className={inputClassName}
              />
            </Field>
          </>
        ) : null}
        {state?.error ? (
          <p className="text-sm text-destructive">{state.error}</p>
        ) : null}
        <Button type="submit" disabled={pending}>
          {t("send")}
        </Button>
      </form>
      {state?.url ? (
        <div className="flex flex-col gap-2 rounded-xl border border-border p-4">
          <p className="text-sm">{t("copyHint", { email: state.email ?? "" })}</p>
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
    </section>
  );
}
