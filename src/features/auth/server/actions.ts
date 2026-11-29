"use server";

import { AuthError } from "next-auth";
import { signIn, signOut } from "@/auth";
import { getRequestIp } from "@/lib/request";
import { EmailTakenError, signUp } from "./signup";
import { RateLimitError, rateLimit } from "./rate-limit";
import { loginSchema, signUpSchema } from "../schema/auth";

export type AuthActionState = { error?: string } | undefined;

function formValue(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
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
  try {
    rateLimit(`login:${ip ?? "unknown"}:${formValue(formData, "email")}`);
    const parsed = loginSchema.safeParse({
      email: formValue(formData, "email"),
      password: formValue(formData, "password"),
    });
    if (!parsed.success) {
      return { error: "Invalid email or password" };
    }
    const locale = formValue(formData, "locale") || "en";
    await signIn("credentials", {
      email: parsed.data.email,
      password: parsed.data.password,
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

export async function signOutAction() {
  await signOut({ redirectTo: "/login" });
}
