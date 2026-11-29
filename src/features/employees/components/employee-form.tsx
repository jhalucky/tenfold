"use client";

import { useActionState, useEffect } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Field, inputClassName } from "@/components/field";
import { useRouter } from "@/i18n/navigation";
import type { ActionState } from "@/lib/form";
import { formatDateOnly } from "@/lib/dates";
import { createEmployeeAction, updateEmployeeAction } from "../server/actions";

type SiteOption = { id: string; name: string };
type TeamOption = { id: string; name: string };

type EmployeeValues = {
  id?: string;
  employeeCode: string;
  fullName: string;
  phone: string;
  email?: string | null;
  joinDate: Date | string;
  status: "ACTIVE" | "INACTIVE";
  siteId: string;
  designation: string;
  effectiveFrom: Date | string;
  teamId?: string | null;
};

export function EmployeeForm({
  employee,
  sites,
  teams,
}: {
  employee?: EmployeeValues;
  sites: SiteOption[];
  teams: TeamOption[];
}) {
  const t = useTranslations("Employees");
  const router = useRouter();
  const action = employee ? updateEmployeeAction : createEmployeeAction;
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    action,
    undefined,
  );

  useEffect(() => {
    if (state?.success) {
      router.push("/employees");
    }
  }, [state, router]);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {employee ? <input type="hidden" name="id" value={employee.id} /> : null}
      <Field label={t("employeeCode")} htmlFor="employeeCode">
        <input
          id="employeeCode"
          name="employeeCode"
          required
          defaultValue={employee?.employeeCode}
          className={inputClassName}
        />
      </Field>
      <Field label={t("fullName")} htmlFor="fullName">
        <input
          id="fullName"
          name="fullName"
          required
          defaultValue={employee?.fullName}
          className={inputClassName}
        />
      </Field>
      <Field label={t("phone")} htmlFor="phone">
        <input
          id="phone"
          name="phone"
          required
          defaultValue={employee?.phone}
          className={inputClassName}
        />
      </Field>
      <Field label={t("email")} htmlFor="email">
        <input
          id="email"
          name="email"
          type="email"
          defaultValue={employee?.email ?? ""}
          className={inputClassName}
        />
      </Field>
      <Field label={t("joinDate")} htmlFor="joinDate">
        <input
          id="joinDate"
          name="joinDate"
          type="date"
          required
          defaultValue={toDateInput(employee?.joinDate)}
          className={inputClassName}
        />
      </Field>
      <Field label={t("status")} htmlFor="status">
        <select
          id="status"
          name="status"
          defaultValue={employee?.status ?? "ACTIVE"}
          className={inputClassName}
        >
          <option value="ACTIVE">{t("active")}</option>
          <option value="INACTIVE">{t("inactive")}</option>
        </select>
      </Field>
      {teams.length > 0 ? (
        <Field label={t("team")} htmlFor="teamId">
          <select
            id="teamId"
            name="teamId"
            defaultValue={employee?.teamId ?? ""}
            className={inputClassName}
          >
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
        <select
          id="siteId"
          name="siteId"
          required
          defaultValue={employee?.siteId}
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
      <Field label={t("designation")} htmlFor="designation">
        <input
          id="designation"
          name="designation"
          required
          defaultValue={employee?.designation}
          className={inputClassName}
        />
      </Field>
      <Field label={t("effectiveFrom")} htmlFor="effectiveFrom">
        <input
          id="effectiveFrom"
          name="effectiveFrom"
          type="date"
          required
          defaultValue={toDateInput(employee?.effectiveFrom)}
          className={inputClassName}
        />
      </Field>
      {state?.error ? (
        <p className="text-sm text-destructive">{state.error}</p>
      ) : null}
      <Button type="submit" disabled={pending}>
        {employee ? t("save") : t("create")}
      </Button>
    </form>
  );
}

function toDateInput(value?: Date | string) {
  if (!value) {
    return "";
  }
  return typeof value === "string" ? value.slice(0, 10) : formatDateOnly(value);
}
