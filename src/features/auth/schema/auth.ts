import { z } from "zod";

export const signUpSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.email(),
  password: z.string().min(8).max(200),
  organizationName: z.string().trim().min(1).max(200),
  teams: z.string().optional().default(""),
});

export const loginPortalSchema = z.enum(["organization", "employee"]);

export const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(1).max(200),
  portal: loginPortalSchema,
});

export const forgotPasswordSchema = z.object({
  email: z.email(),
  portal: loginPortalSchema,
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1),
  password: z.string().min(8).max(200),
});

export type SignUpInput = z.infer<typeof signUpSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type LoginPortal = z.infer<typeof loginPortalSchema>;
