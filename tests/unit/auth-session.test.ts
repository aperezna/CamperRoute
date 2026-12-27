import { describe, expect, it, vi } from "vitest";
import { UnauthorizedError, getSessionOrThrow } from "../../src/infrastructure/auth/session";

describe("getSessionOrThrow", () => {
  it("derives and returns only the server session identity", async () => {
    const getSession = vi.fn().mockResolvedValue({
      user: { id: "user-1", email: "user@example.com", name: "User", role: "admin" },
      session: { id: "session-1" },
    });
    const result = await getSessionOrThrow(new Request("https://example.test"), { getSession });

    expect(result).toEqual({ userId: "user-1", email: "user@example.com", name: "User" });
    expect(getSession).toHaveBeenCalledWith({ headers: expect.any(Headers) });
  });

  it("throws a typed error without exposing account details", async () => {
    const getSession = vi.fn().mockResolvedValue(null);

    await expect(getSessionOrThrow(new Request("https://example.test"), { getSession }))
      .rejects.toBeInstanceOf(UnauthorizedError);
  });
});
