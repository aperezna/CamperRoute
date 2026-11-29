import { describe, expect, it } from "vitest";
import { createHealthHandler } from "../../src/application/health";

describe("GET /api/health", () => {
  it("returns the public healthy contract when the database is reachable", async () => {
    const response = await createHealthHandler(async () => undefined)();

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ data: { status: "ok", db: "up" } });
  });

  it("returns a safe 503 contract for database failures and timeouts", async () => {
    const response = await createHealthHandler(async () => {
      throw new Error("password=secret host=db.internal SELECT * FROM users");
    })();
    const body = await response.json();

    expect(response.status).toBe(503);
    expect(body).toEqual({
      error: { code: "DB_UNAVAILABLE", message: "Database unavailable" },
    });
    expect(JSON.stringify(body)).not.toMatch(/secret|db\.internal|SELECT|password/i);
  });
});
