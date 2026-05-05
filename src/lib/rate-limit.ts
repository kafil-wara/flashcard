type RateLimitOptions = {
  windowMs: number;
  max: number;
  keyPrefix?: string;
};

type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  resetAt: number;
  limit: number;
};

type RateLimitEntry = {
  count: number;
  resetAt: number;
};

const globalForRateLimit = globalThis as unknown as {
  rateLimitStore?: Map<string, RateLimitEntry>;
};

const store = globalForRateLimit.rateLimitStore ?? new Map();

if (process.env.NODE_ENV !== "production") {
  globalForRateLimit.rateLimitStore = store;
}

export function checkRateLimit(
  key: string,
  options: RateLimitOptions,
): RateLimitResult {
  const now = Date.now();
  const fullKey = options.keyPrefix ? `${options.keyPrefix}:${key}` : key;
  const existing = store.get(fullKey);

  if (!existing || existing.resetAt <= now) {
    const resetAt = now + options.windowMs;
    store.set(fullKey, { count: 1, resetAt });
    return {
      allowed: true,
      remaining: Math.max(0, options.max - 1),
      resetAt,
      limit: options.max,
    };
  }

  existing.count += 1;
  store.set(fullKey, existing);

  return {
    allowed: existing.count <= options.max,
    remaining: Math.max(0, options.max - existing.count),
    resetAt: existing.resetAt,
    limit: options.max,
  };
}
