import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/infrastructure/auth/auth";
import { checkAuthRateLimits, getAuthRateLimitKeys } from "@/infrastructure/security/rate-limiter";

const handlers = toNextJsHandler(auth);

export const GET = handlers.GET;

export async function POST(request: Request): Promise<Response> {
  const result = checkAuthRateLimits(await getAuthRateLimitKeys(request));
  if (!result.allowed) {
    return Response.json(
      { error: { code: "RATE_LIMITED", message: "Too many requests" } },
      { status: 429, headers: { "Retry-After": String(result.retryAfterSeconds) } },
    );
  }
  return handlers.POST(request);
}
