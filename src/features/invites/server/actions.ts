"use server";

import { getLocale } from "next-intl/server";
import { signIn } from "@/auth";
import { portalForRole } from "@/features/auth/server/portal";
import { getTenantUser } from "@/features/auth/server/session";
import { RateLimitError, rateLimit } from "@/features/auth/server/rate-limit";
import { formValue } from "@/lib/form";
import { getRequestIp } from "@/lib/request";
import { acceptInvite, sendInvite } from "./invite-service";
import { acceptInviteSchema, inviteRoleSchema } from "../schema/invite";

export type SendInviteState =
  | { error?: string; url?: string; email?: string }
  | undefined;

export type AcceptInviteState = { error?: string } | undefined;

export async function sendInviteAction(
  prev: SendInviteState,
  formData: FormData,
): Promise<SendInviteState> {
  void prev;
  const user = await getTenantUser();
  if (!user) {
    return { error: "Unauthorized" };
  }
  const ip = await getRequestIp();
  try {
    rateLimit(`invite-send:${user.organizationId}:${user.id}`);
    const roleParsed = inviteRoleSchema.safeParse(formValue(formData, "role") || "WORKER");
    const result = await sendInvite(
      user,
      {
        employeeId: formValue(formData, "employeeId"),
        siteId: formValue(formData, "siteId"),
        designation: formValue(formData, "designation"),
        email: formValue(formData, "email"),
        role: roleParsed.success ? roleParsed.data : "WORKER",
        locale: (await getLocale()) === "hi" ? "hi" : "en",
      },
      ip,
    );
    return { url: result.url, email: result.email };
  } catch (error) {
    if (error instanceof RateLimitError) {
      return { error: error.message };
    }
    return { error: error instanceof Error ? error.message : "Could not send invite" };
  }
}

export async function acceptInviteAction(
  prev: AcceptInviteState,
  formData: FormData,
): Promise<AcceptInviteState> {
  void prev;
  const ip = await getRequestIp();
  const parsed = acceptInviteSchema.safeParse({
    token: formValue(formData, "token"),
    password: formValue(formData, "password"),
    name: formValue(formData, "name"),
    phone: formValue(formData, "phone"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  try {
    rateLimit(`invite-accept:${ip ?? "unknown"}:${parsed.data.token.slice(0, 8)}`);
    const { email, password, role } = await acceptInvite(parsed.data, ip);
    const locale = (await getLocale()) === "hi" ? "hi" : "en";
    await signIn("credentials", {
      email,
      password,
      portal: portalForRole(role),
      redirectTo: `/${locale}/attendance`,
    });
  } catch (error) {
    if (error instanceof RateLimitError) {
      return { error: error.message };
    }
    return { error: error instanceof Error ? error.message : "Could not accept invite" };
  }
}
