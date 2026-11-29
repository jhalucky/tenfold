"use server";

import { revalidatePath } from "next/cache";
import { getLocale } from "next-intl/server";
import { getTenantUser } from "@/features/auth/server/session";
import { formValue } from "@/lib/form";
import { getRequestIp } from "@/lib/request";
import {
  addHoliday,
  deleteHoliday,
  importSuggestedHolidays,
} from "./holiday-service";

export type HolidayActionState = { error?: string } | undefined;

export async function addHolidayAction(
  _prev: HolidayActionState,
  formData: FormData,
): Promise<HolidayActionState> {
  const user = await getTenantUser();
  if (!user) {
    return { error: "Unauthorized" };
  }
  const date = formValue(formData, "date");
  const name = formValue(formData, "name");
  if (!date || !name.trim()) {
    return { error: "Date and name are required" };
  }
  try {
    await addHoliday(user, { date, name }, await getRequestIp());
    revalidatePath(`/${await getLocale()}/holidays`);
    return undefined;
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not save" };
  }
}

export async function importSuggestedHolidaysAction(
  formData: FormData,
): Promise<void> {
  const user = await getTenantUser();
  if (!user) {
    throw new Error("Unauthorized");
  }
  const year = Number(formValue(formData, "year")) || new Date().getFullYear();
  const locale = formValue(formData, "locale") === "hi" ? "hi" : "en";
  await importSuggestedHolidays(user, year, await getRequestIp(), locale);
  revalidatePath(`/${await getLocale()}/holidays`);
}

export async function deleteHolidayAction(formData: FormData): Promise<void> {
  const user = await getTenantUser();
  if (!user) {
    throw new Error("Unauthorized");
  }
  await deleteHoliday(user, formValue(formData, "id"), await getRequestIp());
  revalidatePath(`/${await getLocale()}/holidays`);
}
