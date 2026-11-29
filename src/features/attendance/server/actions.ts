"use server";

import { revalidatePath } from "next/cache";
import { getLocale } from "next-intl/server";
import { getTenantUser } from "@/features/auth/server/session";
import { getRequestIp } from "@/lib/request";
import { webPunch } from "./attendance-service";

export type PunchActionState = { error?: string } | undefined;

export async function webPunchAction(
  prev: PunchActionState,
  formData: FormData,
): Promise<PunchActionState> {
  void prev;
  void formData;
  const user = await getTenantUser();
  if (!user) {
    return { error: "Unauthorized" };
  }
  try {
    await webPunch(user, await getRequestIp());
    const locale = await getLocale();
    revalidatePath(`/${locale}/attendance`);
    revalidatePath(`/${locale}/payslips`);
    return undefined;
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Punch failed" };
  }
}
