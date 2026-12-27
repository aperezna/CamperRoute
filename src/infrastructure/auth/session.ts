import { headers as nextHeaders } from "next/headers";
import { auth } from "@/infrastructure/auth/auth";

export class UnauthorizedError extends Error {
  readonly code = "UNAUTHORIZED" as const;

  constructor() {
    super("Unauthorized");
    this.name = "UnauthorizedError";
  }
}

type SessionApi = {
  getSession: (input: { headers: Headers }) => Promise<{
    user: { id: string; email: string; name: string };
  } | null>;
};

export async function getSessionOrThrow(
  request?: Request,
  sessionApi: SessionApi = auth.api,
): Promise<{ userId: string; email: string; name: string }> {
  const requestHeaders = request?.headers ?? await nextHeaders();
  const session = await sessionApi.getSession({ headers: requestHeaders });
  if (!session?.user) throw new UnauthorizedError();
  return {
    userId: session.user.id,
    email: session.user.email,
    name: session.user.name,
  };
}
