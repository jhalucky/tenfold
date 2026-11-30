import { createHash, randomBytes } from "node:crypto";

export const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export function createInviteToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashInviteToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

export function inviteExpiresAt(from = new Date()): Date {
  return new Date(from.getTime() + INVITE_TTL_MS);
}

export function isInviteExpired(expiresAt: Date, now = new Date()): boolean {
  return expiresAt.getTime() <= now.getTime();
}

export function buildInviteUrl(token: string, locale: string): string {
  const base = (process.env.AUTH_URL ?? "http://localhost:3000").replace(/\/$/, "");
  return `${base}/${locale}/invite/${encodeURIComponent(token)}`;
}

export const PASSWORD_RESET_TTL_MS = 60 * 60 * 1000;

export function passwordResetExpiresAt(from = new Date()): Date {
  return new Date(from.getTime() + PASSWORD_RESET_TTL_MS);
}

export function buildPasswordResetUrl(token: string, locale: string): string {
  const base = (process.env.AUTH_URL ?? "http://localhost:3000").replace(/\/$/, "");
  return `${base}/${locale}/reset-password/${encodeURIComponent(token)}`;
}
