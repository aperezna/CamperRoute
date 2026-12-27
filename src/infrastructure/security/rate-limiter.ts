export type RateLimitResult = {
  allowed: boolean;
  retryAfterSeconds: number;
};

export const AUTH_BODY_MAX_BYTES = 16 * 1024;

type Entry = { count: number; expiresAt: number };

export class RateLimiter {
  private readonly entries = new Map<string, Entry>();
  private readonly limit: number;
  private readonly windowMs: number;
  private readonly maxCleanupPerCheck: number;
  private readonly now: () => number;
  private cleanupCursor?: Iterator<[string, Entry]>;

  constructor(options: {
    limit: number;
    windowMs: number;
    maxCleanupPerCheck?: number;
    now?: () => number;
  }) {
    this.limit = options.limit;
    this.windowMs = options.windowMs;
    this.maxCleanupPerCheck = options.maxCleanupPerCheck ?? 100;
    this.now = options.now ?? Date.now;
  }

  get size(): number {
    return this.entries.size;
  }

  check(key: string): RateLimitResult {
    const now = this.now();
    this.cleanup(now);
    const existing = this.entries.get(key);
    if (!existing || existing.expiresAt <= now) {
      this.entries.set(key, { count: 1, expiresAt: now + this.windowMs });
      return { allowed: true, retryAfterSeconds: 0 };
    }
    if (existing.count < this.limit) {
      existing.count += 1;
      return { allowed: true, retryAfterSeconds: 0 };
    }
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.expiresAt - now) / 1000)),
    };
  }

  cleanup(now = this.now()): number {
    let cursor = this.cleanupCursor ?? this.entries.entries();
    let removed = 0;
    let scanned = 0;
    let restarted = false;
    while (scanned < this.maxCleanupPerCheck) {
      const next = cursor.next();
      if (next.done) {
        if (restarted) break;
        cursor = this.entries.entries();
        restarted = true;
        continue;
      }
      scanned += 1;
      if (next.value[1].expiresAt <= now) {
        this.entries.delete(next.value[0]);
        removed += 1;
      }
    }
    this.cleanupCursor = scanned >= this.maxCleanupPerCheck ? cursor : undefined;
    return removed;
  }
}

export type AuthRateLimiters = {
  account: RateLimiter;
  ip: RateLimiter;
  anonymous: RateLimiter;
};

export function createAuthRateLimiters(now?: () => number): AuthRateLimiters {
  return {
    account: new RateLimiter({ limit: 10, windowMs: 60_000, now }),
    ip: new RateLimiter({ limit: 100, windowMs: 60_000, now }),
    anonymous: new RateLimiter({ limit: 10, windowMs: 60_000, now }),
  };
}

export const authRateLimiters = createAuthRateLimiters();

export async function getAuthRateLimitKeys(
  request: Request,
  trustedProxyIpHeader = process.env.TRUSTED_PROXY_IP_HEADER,
): Promise<string[]> {
  const pathname = new URL(request.url).pathname;
  const email = await readEmail(request);
  const keys: string[] = [];

  if (email) keys.push(`auth:email:${pathname}:${email}`);

  const configuredHeader = trustedProxyIpHeader?.trim();
  const trustedIp = configuredHeader ? request.headers.get(configuredHeader)?.trim() : undefined;
  if (trustedIp) keys.push(`auth:ip:${pathname}:${trustedIp}`);

  return keys;
}

export function checkAuthRateLimits(
  keys: string[],
  limiters: AuthRateLimiters = authRateLimiters,
): RateLimitResult {
  let result: RateLimitResult = { allowed: true, retryAfterSeconds: 0 };
  for (const key of keys) {
    const limiter = key.startsWith("auth:email:")
      ? limiters.account
      : key.startsWith("auth:ip:")
        ? limiters.ip
        : limiters.anonymous;
    const current = limiter.check(key);
    if (!current.allowed) result = current;
  }
  return result;
}

async function readEmail(request: Request): Promise<string | undefined> {
  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > AUTH_BODY_MAX_BYTES) return undefined;

  const body = request.clone().body;
  if (!body) return undefined;
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > AUTH_BODY_MAX_BYTES) {
        await reader.cancel();
        return undefined;
      }
      chunks.push(value);
    }
  } catch {
    return undefined;
  }

  try {
    const bytes = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    const parsed: unknown = JSON.parse(new TextDecoder().decode(bytes));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return undefined;
    const candidate = (parsed as { email?: unknown }).email;
    if (typeof candidate !== "string") return undefined;
    const normalized = candidate.trim().toLowerCase();
    return normalized.includes("@") && normalized.length <= 254 ? normalized : undefined;
  } catch {
    return undefined;
  }
}
