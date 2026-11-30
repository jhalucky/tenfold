"use server";

import { revalidatePath } from "next/cache";
import { getLocale } from "next-intl/server";
import { getTenantUser } from "@/features/auth/server/session";
import { formValue, type ActionState } from "@/lib/form";
import { getRequestIp } from "@/lib/request";
import { shiftInputSchema } from "../schema/shift";
import { assignShift, createShift, deleteShift, updateShift } from "./shift-service";

function readWeekOffs(formData: FormData) {
  return formData
    .getAll("weekOffWeekdays")
    .map((value) => (typeof value === "string" ? Number(value) : Number.NaN))
    .filter((value) => Number.isInteger(value));
}

function readShiftForm(formData: FormData) {
  return shiftInputSchema.safeParse({
    name: formValue(formData, "name"),
    startTime: formValue(formData, "startTime"),
    endTime: formValue(formData, "endTime"),
    breakMinutes: formValue(formData, "breakMinutes"),
    lateGraceMinutes: formValue(formData, "lateGraceMinutes"),
    overtimeMultiplier: formValue(formData, "overtimeMultiplier"),
    offDayCountsAsOvertime: formData.get("offDayCountsAsOvertime") ? "on" : undefined,
    weekOffWeekdays: readWeekOffs(formData),
  });
}

export async function createShiftAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getTenantUser();
  if (!user) {
    return { error: "Unauthorized" };
  }
  const parsed = readShiftForm(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  try {
    await createShift(user, parsed.data, await getRequestIp());
    const locale = await getLocale();
    revalidatePath(`/${locale}/shifts`);
    return { success: "created" };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Save failed" };
  }
}

export async function updateShiftAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getTenantUser();
  if (!user) {
    return { error: "Unauthorized" };
  }
  const parsed = readShiftForm(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  try {
    await updateShift(
      user,
      formValue(formData, "id"),
      parsed.data,
      await getRequestIp(),
    );
    const locale = await getLocale();
    revalidatePath(`/${locale}/shifts`);
    return { success: "saved" };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Save failed" };
  }
}

export async function deleteShiftAction(formData: FormData): Promise<void> {
  const user = await getTenantUser();
  if (!user) {
    throw new Error("Unauthorized");
  }
  await deleteShift(user, formValue(formData, "id"), await getRequestIp());
  const locale = await getLocale();
  revalidatePath(`/${locale}/shifts`);
}

export async function assignShiftAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getTenantUser();
  if (!user) {
    return { error: "Unauthorized" };
  }
  try {
    await assignShift(
      user,
      {
        employeeId: formValue(formData, "employeeId"),
        shiftId: formValue(formData, "shiftId"),
        effectiveFrom: formValue(formData, "effectiveFrom"),
      },
      await getRequestIp(),
    );
    const locale = await getLocale();
    const employeeId = formValue(formData, "employeeId");
    revalidatePath(`/${locale}/employees/${employeeId}`);
    revalidatePath(`/${locale}/payslips`);
    revalidatePath(`/${locale}/attendance`);
    return { success: "saved" };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Save failed" };
  }
}
