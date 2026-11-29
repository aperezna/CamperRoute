import { describe, expect, it } from "vitest";

const databaseUrl = process.env.DATABASE_URL ?? "postgresql://camperroute:local-development-only@127.0.0.1:5432/camperroute";

describe("GET /api/health integration", () => {
  it("reports the local PostgreSQL service when it is available", async (context) => {
    process.env.DATABASE_URL = databaseUrl;
    const { GET } = await import("../../src/app/api/health/route");
    const response = await GET();

    if (response.status === 503) {
      console.warn(`Skipping PostgreSQL integration: ${databaseUrl} is unavailable`);
      context.skip();
      return;
    }

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ data: { status: "ok", db: "up" } });
  });

  it("keeps database failure details out of the public contract", async () => {
    const { createHealthHandler } = await import("../../src/application/health");
    const response = await createHealthHandler(async () => {
      throw new Error("password=secret host=db.internal timeout");
    })();

    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({
      error: { code: "DB_UNAVAILABLE", message: "Database unavailable" },
    });
  });
});
