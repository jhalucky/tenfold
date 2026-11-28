import { describe, expect, it } from "vitest";
import { RateLimitError, rateLimit, resetRateLimitForTests } from "./rate-limit";

describe("rateLimit", () => {
  it("blocks a key after the limit", () => {
    resetRateLimitForTests();
    rateLimit("login:1.1.1.1", 2, 60_000);
    rateLimit("login:1.1.1.1", 2, 60_000);
    expect(() => rateLimit("login:1.1.1.1", 2, 60_000)).toThrow(RateLimitError);
  });
});
