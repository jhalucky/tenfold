"use client";

import { useActionState, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Field, inputClassName, textareaClassName } from "@/components/field";
import { Link } from "@/i18n/navigation";
import type { ActionState } from "@/lib/form";
import { updateOrganizationAction } from "@/features/organizations/server/actions";
import { createSiteAction } from "@/features/sites/server/actions";
import { createEmployeeAction } from "@/features/employees/server/actions";

type OrgValues = {
  name: string;
  countryCode: string;
  currency: string;
  timezone: string;
  locale: string;
};

type SiteOption = { id: string; name: string };

export function OnboardingWizard({
  organization,
  sites,
}: {
  organization: OrgValues;
  sites: SiteOption[];
}) {
  const t = useTranslations("Onboarding");
  const [step, setStep] = useState(sites.length > 0 ? 3 : 1);
  const [localSites, setLocalSites] = useState(sites);

  return (
    <div className="flex flex-col gap-6">
      <ol className="flex gap-2 text-sm text-muted-foreground">
        <li className={step === 1 ? "font-medium text-foreground" : ""}>
          1. {t("stepOrg")}
        </li>
        <li className={step === 2 ? "font-medium text-foreground" : ""}>
          2. {t("stepSite")}
        </li>
        <li className={step === 3 ? "font-medium text-foreground" : ""}>
          3. {t("stepEmployees")}
        </li>
      </ol>
      {step === 1 ? (
        <OrgStep
          organization={organization}
          onDone={() => setStep(2)}
        />
      ) : null}
      {step === 2 ? (
        <SiteStep
          onDone={(site) => {
            setLocalSites((current) =>
              current.some((row) => row.id === site.id)
                ? current
                : [...current, site],
            );
            setStep(3);
          }}
          onBack={() => setStep(1)}
        />
      ) : null}
      {step === 3 ? (
        <EmployeeStep sites={localSites} onBack={() => setStep(2)} />
      ) : null}
    </div>
  );
}

function OrgStep({
  organization,
  onDone,
}: {
  organization: OrgValues;
  onDone: () => void;
}) {
  const t = useTranslations("Onboarding");
  const [state, action, pending] = useActionState<ActionState, FormData>(
    async (prev, formData) => {
      const result = await updateOrganizationAction(prev, formData);
      if (result?.success) {
        onDone();
      }
      return result;
    },
    undefined,
  );

  return (
    <form action={action} className="flex flex-col gap-4">
      <Field label={t("orgName")} htmlFor="name">
        <input
          id="name"
          name="name"
          required
          defaultValue={organization.name}
          className={inputClassName}
        />
      </Field>
      <Field label={t("country")} htmlFor="countryCode">
        <select
          id="countryCode"
          name="countryCode"
          defaultValue={organization.countryCode}
          className={inputClassName}
        >
          <option value="IN">IN</option>
        </select>
      </Field>
      <Field label={t("currency")} htmlFor="currency">
        <input
          id="currency"
          name="currency"
          required
          defaultValue={organization.currency}
          className={inputClassName}
        />
      </Field>
      <Field label={t("timezone")} htmlFor="timezone">
        <select
          id="timezone"
          name="timezone"
          required
          defaultValue={organization.timezone}
          className={inputClassName}
        >
          <option value="Asia/Kolkata">India (Asia/Kolkata)</option>
          <option value="UTC">UTC</option>
          <option value="Asia/Dubai">Asia/Dubai</option>
          <option value="Asia/Singapore">Asia/Singapore</option>
        </select>
      </Field>
      <Field label={t("locale")} htmlFor="locale">
        <select
          id="locale"
          name="locale"
          defaultValue={organization.locale}
          className={inputClassName}
        >
          <option value="en">English</option>
          <option value="hi">हिन्दी</option>
        </select>
      </Field>
      {state?.error ? (
        <p className="text-sm text-destructive">{state.error}</p>
      ) : null}
      <Button type="submit" disabled={pending}>
        {t("continue")}
      </Button>
    </form>
  );
}

function SiteStep({
  onDone,
  onBack,
}: {
  onDone: (site: SiteOption) => void;
  onBack: () => void;
}) {
  const t = useTranslations("Onboarding");
  const [state, action, pending] = useActionState<ActionState, FormData>(
    async (prev, formData) => {
      const result = await createSiteAction(prev, formData);
      if (result?.success && result.siteId && result.siteName) {
        onDone({ id: result.siteId, name: result.siteName });
      }
      return result;
    },
    undefined,
  );

  return (
    <form action={action} className="flex flex-col gap-4">
      <Field label={t("siteName")} htmlFor="name">
        <input id="name" name="name" required className={inputClassName} />
      </Field>
      <Field label={t("address")} htmlFor="address">
        <textarea id="address" name="address" required className={textareaClassName} />
      </Field>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label={t("lat")} htmlFor="lat">
          <input
            id="lat"
            name="lat"
            type="number"
            step="0.000001"
            required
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
            className={inputClassName}
          />
        </Field>
      </div>
      <p className="text-sm text-muted-foreground">{t("mapDeferred")}</p>
      <Field label={t("geofenceRadiusM")} htmlFor="geofenceRadiusM">
        <input
          id="geofenceRadiusM"
          name="geofenceRadiusM"
          type="number"
          min={10}
          defaultValue="100"
          required
          className={inputClassName}
        />
      </Field>
      {state?.error ? (
        <p className="text-sm text-destructive">{state.error}</p>
      ) : null}
      <div className="flex gap-2">
        <Button type="button" variant="outline" onClick={onBack}>
          {t("back")}
        </Button>
        <Button type="submit" disabled={pending}>
          {t("continue")}
        </Button>
      </div>
    </form>
  );
}

function EmployeeStep({
  sites,
  onBack,
}: {
  sites: SiteOption[];
  onBack: () => void;
}) {
  const t = useTranslations("Onboarding");
  const [state, action, pending] = useActionState<ActionState, FormData>(
    createEmployeeAction,
    undefined,
  );

  return (
    <div className="flex flex-col gap-4">
      <form action={action} className="flex flex-col gap-4">
        <Field label={t("employeeCode")} htmlFor="employeeCode">
          <input id="employeeCode" name="employeeCode" required className={inputClassName} />
        </Field>
        <Field label={t("fullName")} htmlFor="fullName">
          <input id="fullName" name="fullName" required className={inputClassName} />
        </Field>
        <Field label={t("phone")} htmlFor="phone">
          <input id="phone" name="phone" required className={inputClassName} />
        </Field>
        <Field label={t("email")} htmlFor="email">
          <input id="email" name="email" type="email" className={inputClassName} />
        </Field>
        <Field label={t("joinDate")} htmlFor="joinDate">
          <input id="joinDate" name="joinDate" type="date" required className={inputClassName} />
        </Field>
        <input type="hidden" name="status" value="ACTIVE" />
        <Field label={t("site")} htmlFor="siteId">
          <select id="siteId" name="siteId" required className={inputClassName}>
            {sites.map((site) => (
              <option key={site.id} value={site.id}>
                {site.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t("designation")} htmlFor="designation">
          <input id="designation" name="designation" required className={inputClassName} />
        </Field>
        <Field label={t("effectiveFrom")} htmlFor="effectiveFrom">
          <input
            id="effectiveFrom"
            name="effectiveFrom"
            type="date"
            required
            className={inputClassName}
          />
        </Field>
        {state?.error ? (
          <p className="text-sm text-destructive">{state.error}</p>
        ) : null}
        {state?.success ? (
          <p className="text-sm">{t("employeeAdded")}</p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={onBack}>
            {t("back")}
          </Button>
          <Button type="submit" disabled={pending || sites.length === 0}>
            {t("addEmployee")}
          </Button>
        </div>
      </form>
      <Link href="/attendance" className="text-sm underline">
        {t("finish")}
      </Link>
    </div>
  );
}
