"use server";

import { revalidatePath } from "next/cache";
import { getLocale } from "next-intl/server";
import { getTenantUser } from "@/features/auth/server/session";
import { formValue } from "@/lib/form";
import { parseCoord } from "@/lib/geo";
import { getRequestIp } from "@/lib/request";
import { webPunch } from "./attendance-service";

export type PunchActionState = { error?: string } | undefined;

export async function webPunchAction(
  prev: PunchActionState,
  formData: FormData,
): Promise<PunchActionState> {
  void prev;
  const user = await getTenantUser();
  if (!user) {
    return { error: "Unauthorized" };
  }
  const lat = parseCoord(formValue(formData, "lat"), -90, 90);
  const lng = parseCoord(formValue(formData, "lng"), -180, 180);
  const coords = lat != null && lng != null ? { lat, lng } : null;
  try {
    await webPunch(user, await getRequestIp(), coords);
    const locale = await getLocale();
    revalidatePath(`/${locale}/attendance`);
    revalidatePath(`/${locale}/payslips`);
    return undefined;
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Punch failed" };
  }
}
