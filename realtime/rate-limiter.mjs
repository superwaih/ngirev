export class FixedWindowRateLimiter {
  constructor({ limit, windowMs, now = () => Date.now() }) {
    this.limit = limit;
    this.windowMs = windowMs;
    this.now = now;
    this.entries = new Map();
  }

  take(key) {
    const now = this.now();
    const current = this.entries.get(key);
    if (!current || now >= current.resetAt) {
      this.entries.set(key, { count: 1, resetAt: now + this.windowMs });
      return { allowed: true, remaining: this.limit - 1, retryAfterMs: 0 };
    }
    if (current.count >= this.limit) {
      return { allowed: false, remaining: 0, retryAfterMs: current.resetAt - now };
    }
    current.count += 1;
    return { allowed: true, remaining: this.limit - current.count, retryAfterMs: 0 };
  }

  prune() {
    const now = this.now();
    for (const [key, value] of this.entries) if (value.resetAt <= now) this.entries.delete(key);
  }
}