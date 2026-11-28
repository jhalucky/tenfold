"use server";

import { getTenantUser } from "@/features/auth/server/session";
import { formValue, type ActionState } from "@/lib/form";
import { getRequestIp } from "@/lib/request";
import { siteInputSchema } from "../schema/site";
import { createSite, deleteSite, updateSite } from "./site-service";

function readSiteForm(formData: FormData) {
  return siteInputSchema.safeParse({
    name: formValue(formData, "name"),
    address: formValue(formData, "address"),
    lat: formValue(formData, "lat"),
    lng: formValue(formData, "lng"),
    geofenceRadiusM: formValue(formData, "geofenceRadiusM"),
    timezone: formValue(formData, "timezone") || undefined,
  });
}

export async function createSiteAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getTenantUser();
  if (!user) {
    return { error: "Unauthorized" };
  }
  const parsed = readSiteForm(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  try {
    const site = await createSite(user, parsed.data, await getRequestIp());
    return { success: "created", siteId: site.id, siteName: site.name };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Save failed" };
  }
}

export async function updateSiteAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getTenantUser();
  if (!user) {
    return { error: "Unauthorized" };
  }
  const id = formValue(formData, "id");
  const parsed = readSiteForm(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  try {
    await updateSite(user, id, parsed.data, await getRequestIp());
    return { success: "saved" };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Save failed" };
  }
}

export async function deleteSiteAction(formData: FormData): Promise<void> {
  const user = await getTenantUser();
  if (!user) {
    throw new Error("Unauthorized");
  }
  await deleteSite(user, formValue(formData, "id"), await getRequestIp());
}
