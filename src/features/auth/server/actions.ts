"use server";

import { AuthError } from "next-auth";
import { signIn, signOut } from "@/auth";
import { getTenantUser } from "@/features/auth/server/session";
import { formValue } from "@/lib/form";
import { getRequestIp } from "@/lib/request";
import { authenticateCredentials } from "./authenticate";
import {
  completePasswordReset,
  issuePasswordResetLink,
  requestPasswordReset,
} from "./password-reset";
import { EmailTakenError, signUp } from "./signup";
import { RateLimitError, rateLimit } from "./rate-limit";
import {
  forgotPasswordSchema,
  loginPortalSchema,
  loginSchema,
  resetPasswordSchema,
  signUpSchema,
  type LoginPortal,
} from "../schema/auth";

export type AuthActionState = { error?: string; success?: string } | undefined;
export type IssueResetState = { error?: string; url?: string } | undefined;

function readPortal(formData: FormData): LoginPortal {
  const parsed = loginPortalSchema.safeParse(formValue(formData, "portal"));
  return parsed.success ? parsed.data : "employee";
}

export async function signUpAction(
  _prev: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const ip = await getRequestIp();
  try {
    rateLimit(`signup:${ip ?? "unknown"}`);
    const parsed = signUpSchema.safeParse({
      name: formValue(formData, "name"),
      email: formValue(formData, "email"),
      password: formValue(formData, "password"),
      organizationName: formValue(formData, "organizationName"),
      teams: formValue(formData, "teams"),
    });
    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
    }
    const logo = formData.get("logo");
    await signUp(parsed.data, ip, {
      logo: logo instanceof File ? logo : null,
    });
    const locale = formValue(formData, "locale") || "en";
    await signIn("credentials", {
      email: parsed.data.email,
      password: parsed.data.password,
      portal: "organization",
      redirectTo: `/${locale}/onboarding`,
    });
  } catch (error) {
    if (error instanceof RateLimitError || error instanceof EmailTakenError) {
      return { error: error.message };
    }
    throw error;
  }
}

export async function loginAction(
  _prev: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const ip = await getRequestIp();
  const portal = readPortal(formData);
  const email = formValue(formData, "email");
  try {
    rateLimit(`login:${ip ?? "unknown"}:${portal}:${email}`);
    const parsed = loginSchema.safeParse({
      email,
      password: formValue(formData, "password"),
      portal,
    });
    if (!parsed.success) {
      return { error: "Invalid email or password" };
    }
    const check = await authenticateCredentials(
      parsed.data.email,
      parsed.data.password,
      portal,
    );
    if (!check.ok) {
      if (check.reason === "wrong_portal") {
        return {
          error:
            portal === "organization"
              ? "This account uses employee login"
              : "This account uses organization login",
        };
      }
      return { error: "Invalid email or password" };
    }
    const locale = formValue(formData, "locale") || "en";
    await signIn("credentials", {
      email: parsed.data.email,
      password: parsed.data.password,
      portal,
      redirectTo: `/${locale}/attendance`,
    });
  } catch (error) {
    if (error instanceof RateLimitError) {
      return { error: error.message };
    }
    if (error instanceof AuthError) {
      return { error: "Invalid email or password" };
    }
    throw error;
  }
}

export async function forgotPasswordAction(
  _prev: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const ip = await getRequestIp();
  const portal = readPortal(formData);
  const email = formValue(formData, "email");
  try {
    rateLimit(`forgot:${ip ?? "unknown"}:${portal}:${email}`, 5, 60_000);
    const parsed = forgotPasswordSchema.safeParse({ email, portal });
    if (!parsed.success) {
      return { success: "sent" };
    }
    const locale = formValue(formData, "locale") || "en";
    await requestPasswordReset(parsed.data.email, portal, locale);
    return { success: "sent" };
  } catch (error) {
    if (error instanceof RateLimitError) {
      return { error: error.message };
    }
    throw error;
  }
}

export async function resetPasswordAction(
  _prev: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const ip = await getRequestIp();
  try {
    rateLimit(`reset:${ip ?? "unknown"}`);
    const parsed = resetPasswordSchema.safeParse({
      token: formValue(formData, "token"),
      password: formValue(formData, "password"),
    });
    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
    }
    const { portal } = await completePasswordReset(
      parsed.data.token,
      parsed.data.password,
    );
    return { success: portal };
  } catch (error) {
    if (error instanceof RateLimitError) {
      return { error: error.message };
    }
    return { error: error instanceof Error ? error.message : "Reset failed" };
  }
}

export async function issuePasswordResetAction(
  _prev: IssueResetState,
  formData: FormData,
): Promise<IssueResetState> {
  const user = await getTenantUser();
  if (!user) {
    return { error: "Unauthorized" };
  }
  try {
    rateLimit(`issue-reset:${user.organizationId}:${user.id}`, 10, 60_000);
    const locale = formValue(formData, "locale") || "en";
    const result = await issuePasswordResetLink(
      user,
      formValue(formData, "employeeId"),
      locale,
    );
    return { url: result.url };
  } catch (error) {
    if (error instanceof RateLimitError) {
      return { error: error.message };
    }
    return { error: error instanceof Error ? error.message : "Could not create reset link" };
  }
}

export async function signOutAction() {
  await signOut({ redirectTo: "/login" });
}
