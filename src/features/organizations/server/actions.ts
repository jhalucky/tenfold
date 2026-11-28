"use server";

import { getTenantUser } from "@/features/auth/server/session";
import { formValue, type ActionState } from "@/lib/form";
import { getRequestIp } from "@/lib/request";
import { organizationDetailsSchema } from "../schema/organization";
import { updateOrganization } from "./update-organization";

export async function updateOrganizationAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getTenantUser();
  if (!user) {
    return { error: "Unauthorized" };
  }
  const parsed = organizationDetailsSchema.safeParse({
    name: formValue(formData, "name"),
    countryCode: formValue(formData, "countryCode"),
    currency: formValue(formData, "currency"),
    timezone: formValue(formData, "timezone"),
    locale: formValue(formData, "locale"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  try {
    await updateOrganization(user, parsed.data, await getRequestIp());
    return { success: "saved" };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Save failed" };
  }
}
