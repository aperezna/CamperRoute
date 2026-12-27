import { describe, expect, it } from "vitest";
import {
  RateLimiter,
  checkAuthRateLimits,
  createAuthRateLimiters,
  getAuthRateLimitKeys,
} from "../../src/infrastructure/security/rate-limiter";

describe("RateLimiter", () => {
  it("allows the configured number of requests and returns a retry delay when full", () => {
    let now = 1_000;
    const limiter = new RateLimiter({ limit: 2, windowMs: 10_000, now: () => now });

    expect(limiter.check("user:1")).toEqual({ allowed: true, retryAfterSeconds: 0 });
    expect(limiter.check("user:1")).toEqual({ allowed: true, retryAfterSeconds: 0 });
    expect(limiter.check("user:1")).toEqual({ allowed: false, retryAfterSeconds: 10 });

    now += 10_000;
    expect(limiter.check("user:1")).toEqual({ allowed: true, retryAfterSeconds: 0 });
  });

  it("purges expired entries in bounded batches", () => {
    let now = 0;
    const limiter = new RateLimiter({ limit: 1, windowMs: 100, maxCleanupPerCheck: 1, now: () => now });

    limiter.check("a");
    limiter.check("b");
    limiter.check("c");
    now = 100;

    expect(limiter.cleanup()).toBe(1);
    expect(limiter.size).toBe(2);
    expect(limiter.cleanup()).toBe(1);
    expect(limiter.size).toBe(1);
  });

  it("ignores spoofable forwarding headers when no trusted proxy header is configured", async () => {
    const request = new Request("https://example.test/api/auth/sign-up/email", {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": "203.0.113.10", "x-real-ip": "203.0.113.11" },
      body: JSON.stringify({ email: "user@example.com" }),
    });

    await expect(getAuthRateLimitKeys(request, "")).resolves.toEqual([
      "auth:email:/api/auth/sign-up/email:user@example.com",
    ]);
  });

  it("isolates account buckets while preserving the original body stream", async () => {
    const request = new Request("https://example.test/api/auth/sign-in/email", {
      method: "POST",
      headers: { "content-type": "application/json", "x-real-ip": "203.0.113.21" },
      body: JSON.stringify({ email: "UserA@Test.com" }),
    });
    const limiters = createAuthRateLimiters();
    const keysA = await getAuthRateLimitKeys(request, "x-real-ip");
    const keysB = await getAuthRateLimitKeys(new Request("https://example.test/api/auth/sign-in/email", {
      method: "POST",
      headers: { "content-type": "application/json", "x-real-ip": "203.0.113.22" },
      body: JSON.stringify({ email: "userB@test.com" }),
    }), "x-real-ip");

    for (let index = 0; index < 10; index += 1) checkAuthRateLimits(keysA, limiters);
    expect(checkAuthRateLimits(keysA, limiters).allowed).toBe(false);
    expect(checkAuthRateLimits(keysB, limiters).allowed).toBe(true);
    expect(await request.json()).toEqual({ email: "UserA@Test.com" });
  });

  it("uses the configured trusted proxy header to stop sign-up spraying", async () => {
    const limiters = createAuthRateLimiters();
    const makeRequest = (email: string) => new Request("https://example.test/api/auth/sign-up/email", {
      method: "POST",
      headers: { "content-type": "application/json", "x-real-ip": "203.0.113.20" },
      body: JSON.stringify({ email }),
    });

    for (let index = 0; index < 100; index += 1) {
      const keys = await getAuthRateLimitKeys(makeRequest(`spray-${index}@example.com`), "x-real-ip");
      expect(checkAuthRateLimits(keys, limiters).allowed).toBe(true);
    }
    const keys = await getAuthRateLimitKeys(makeRequest("spray-final@example.com"), "x-real-ip");
    expect(checkAuthRateLimits(keys, limiters).allowed).toBe(false);
  });

  it("falls back to an anonymous bucket for malformed JSON without consuming the stream", async () => {
    const request = new Request("https://example.test/api/auth/sign-up/email", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{invalid",
    });

    await expect(getAuthRateLimitKeys(request, "")).resolves.toEqual([]);
    expect(await request.text()).toBe("{invalid");
  });
});
