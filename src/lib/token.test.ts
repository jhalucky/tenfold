import { describe, expect, it } from "vitest";
import {
  buildInviteUrl,
  buildPasswordResetUrl,
  createInviteToken,
  hashInviteToken,
  inviteExpiresAt,
  isInviteExpired,
  passwordResetExpiresAt,
} from "./token";

describe("invite tokens", () => {
  it("hashes the same token the same way and never stores the raw value", () => {
    const token = createInviteToken();
    expect(token).toHaveLength(43);
    expect(hashInviteToken(token)).toBe(hashInviteToken(token));
    expect(hashInviteToken(token)).not.toBe(token);
    expect(hashInviteToken("a")).not.toBe(hashInviteToken("b"));
  });

  it("expires after seven days", () => {
    const sent = new Date("2026-01-01T00:00:00.000Z");
    const expires = inviteExpiresAt(sent);
    expect(isInviteExpired(expires, new Date("2026-01-07T23:59:59.000Z"))).toBe(
      false,
    );
    expect(isInviteExpired(expires, new Date("2026-01-08T00:00:01.000Z"))).toBe(
      true,
    );
  });

  it("builds a locale path without putting the org id in the URL", () => {
    expect(buildInviteUrl("abc", "hi")).toBe(
      "http://localhost:3000/hi/invite/abc",
    );
    expect(buildPasswordResetUrl("abc", "en")).toBe(
      "http://localhost:3000/en/reset-password/abc",
    );
  });

  it("expires password reset tokens after one hour", () => {
    const sent = new Date("2026-01-01T00:00:00.000Z");
    const expires = passwordResetExpiresAt(sent);
    expect(isInviteExpired(expires, new Date("2026-01-01T00:59:00.000Z"))).toBe(
      false,
    );
    expect(isInviteExpired(expires, new Date("2026-01-01T01:00:01.000Z"))).toBe(
      true,
    );
  });
});
