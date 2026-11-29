"use client";

import { useActionState, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Field, inputClassName, textareaClassName } from "@/components/field";
import { LocationFields } from "@/components/location-fields";
import { Link } from "@/i18n/navigation";
import type { ActionState } from "@/lib/form";
import { OrganizationForm } from "@/features/organizations/components/organization-form";
import { createSiteAction } from "@/features/sites/server/actions";
import { createEmployeeAction } from "@/features/employees/server/actions";

type OrgValues = {
  name: string;
  countryCode: string;
  currency: string;
  timezone: string;
  locale: string;
  logoPath?: string | null;
  teams: string;
};

type SiteOption = { id: string; name: string };

export function OnboardingWizard({
  organization,
  sites,
  teams,
}: {
  organization: OrgValues;
  sites: SiteOption[];
  teams: Array<{ id: string; name: string }>;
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
        <EmployeeStep sites={localSites} teams={teams} onBack={() => setStep(2)} />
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
  return (
    <OrganizationForm
      organization={organization}
      submitLabel={t("continue")}
      onSuccess={onDone}
    />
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
      <LocationFields />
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
  teams,
  onBack,
}: {
  sites: SiteOption[];
  teams: Array<{ id: string; name: string }>;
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
        {teams.length > 0 ? (
          <Field label={t("team")} htmlFor="teamId">
            <select id="teamId" name="teamId" className={inputClassName}>
              <option value="">{t("noTeam")}</option>
              {teams.map((team) => (
                <option key={team.id} value={team.id}>
                  {team.name}
                </option>
              ))}
            </select>
          </Field>
        ) : null}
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
