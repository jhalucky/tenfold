"use server";

import { getLocale } from "next-intl/server";
import { getTenantUser } from "@/features/auth/server/session";
import { redirect } from "@/i18n/navigation";
import { formValue, type ActionState } from "@/lib/form";
import { getRequestIp } from "@/lib/request";
import { employeeInputSchema } from "../schema/employee";
import {
  createEmployee,
  importEmployeesCsv,
  softDeleteEmployee,
  updateEmployee,
} from "./employee-service";

export type ImportActionState =
  | { error?: string; errorCsv?: string; imported?: number }
  | undefined;

function readEmployeeForm(formData: FormData) {
  return employeeInputSchema.safeParse({
    employeeCode: formValue(formData, "employeeCode"),
    fullName: formValue(formData, "fullName"),
    phone: formValue(formData, "phone"),
    email: formValue(formData, "email"),
    joinDate: formValue(formData, "joinDate"),
    status: formValue(formData, "status") || "ACTIVE",
    siteId: formValue(formData, "siteId"),
    designation: formValue(formData, "designation"),
    effectiveFrom: formValue(formData, "effectiveFrom"),
    teamId: formValue(formData, "teamId"),
  });
}

export async function createEmployeeAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getTenantUser();
  if (!user) {
    return { error: "Unauthorized" };
  }
  const parsed = readEmployeeForm(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  try {
    await createEmployee(user, parsed.data, await getRequestIp());
    return { success: "created" };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Save failed" };
  }
}

export async function updateEmployeeAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getTenantUser();
  if (!user) {
    return { error: "Unauthorized" };
  }
  const parsed = readEmployeeForm(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  try {
    await updateEmployee(
      user,
      formValue(formData, "id"),
      parsed.data,
      await getRequestIp(),
    );
    return { success: "saved" };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Save failed" };
  }
}

export async function deleteEmployeeAction(formData: FormData): Promise<void> {
  const user = await getTenantUser();
  if (!user) {
    throw new Error("Unauthorized");
  }
  await softDeleteEmployee(user, formValue(formData, "id"), await getRequestIp());
  const locale = await getLocale();
  redirect({ href: "/employees?deactivated=1", locale });
}

export async function importEmployeesAction(
  _prev: ImportActionState,
  formData: FormData,
): Promise<ImportActionState> {
  const user = await getTenantUser();
  if (!user) {
    return { error: "Unauthorized" };
  }
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Choose a CSV file" };
  }
  const csvText = await file.text();
  try {
    const result = await importEmployeesCsv(user, csvText, await getRequestIp());
    if (!result.ok) {
      return {
        error: `${result.errorCount} rows failed validation`,
        errorCsv: result.errorCsv,
      };
    }
    return { imported: result.imported };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Import failed" };
  }
}
