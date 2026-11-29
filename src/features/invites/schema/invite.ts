import { z } from "zod";
import type { MembershipRole } from "@/lib/permissions/can";

export const PENDING_PROFILE_NAME = "Invited";
export const PENDING_PROFILE_PHONE = "00000000";

export const inviteRoleSchema = z.enum([
  "HR_ADMIN",
  "FINANCE",
  "SUPERVISOR",
  "WORKER",
]);

export type InviteRole = z.infer<typeof inviteRoleSchema>;

const optionalId = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  z.string().min(1).optional(),
);

export const sendInviteSchema = z
  .object({
    employeeId: optionalId,
    siteId: optionalId,
    designation: z
      .string()
      .trim()
      .max(100)
      .optional()
      .transform((value) => (value ? value : "Team member")),
    email: z.email(),
    role: inviteRoleSchema.default("WORKER"),
    locale: z.enum(["en", "hi"]).default("en"),
  })
  .refine((value) => Boolean(value.employeeId || value.siteId), {
    message: "Choose a site",
    path: ["siteId"],
  });

export const acceptInviteSchema = z.object({
  token: z.string().min(20).max(80),
  password: z.string().min(8).max(200),
  name: z.string().trim().min(1).max(100),
  phone: z.string().trim().min(8).max(20),
});

export function assignableInviteRoles(actor: MembershipRole): InviteRole[] {
  if (actor === "OWNER" || actor === "HR_ADMIN") {
    return ["HR_ADMIN", "FINANCE", "SUPERVISOR", "WORKER"];
  }
  if (actor === "SUPERVISOR" || actor === "FINANCE") {
    return ["WORKER"];
  }
  return [];
}

export type SendInviteInput = z.infer<typeof sendInviteSchema>;
export type AcceptInviteInput = z.infer<typeof acceptInviteSchema>;
