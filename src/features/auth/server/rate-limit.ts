export class RateLimitError extends Error {
  constructor() {
    super("Too many attempts. Try again in a minute.");
    this.name = "RateLimitError";
  }
}

const windows = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(
  key: string,
  limit = 10,
  windowMs = 60_000,
): void {
  const now = Date.now();
  const current = windows.get(key);
  if (!current || current.resetAt < now) {
    windows.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }
  current.count += 1;
  if (current.count > limit) {
    throw new RateLimitError();
  }
}

export function resetRateLimitForTests() {
  windows.clear();
}
