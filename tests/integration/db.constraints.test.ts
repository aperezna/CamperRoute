import { describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { db } from "../../src/infrastructure/db";

async function expectForeignKeyViolation(operation: Promise<unknown>): Promise<void> {
  try {
    await operation;
    throw new Error("Expected PostgreSQL foreign-key violation");
  } catch (error) {
    const candidate = error as { cause?: { code?: string }; code?: string };
    expect(candidate.code ?? candidate.cause?.code).toBe("23503");
  }
}

describe("PostgreSQL foreign-key behavior", () => {
  it("blocks cross-tenant route and POI references at PostgreSQL level", async () => {
    const userA = `db-test-a-${crypto.randomUUID()}`;
    const userB = `db-test-b-${crypto.randomUUID()}`;
    const vehicleId = crypto.randomUUID();
    const routeId = crypto.randomUUID();
    try {
      await db.execute(sql`insert into "user" (id, name, email, email_verified, created_at, updated_at) values (${userA}, 'DB test A', ${`${userA}@example.test`}, false, now(), now()), (${userB}, 'DB test B', ${`${userB}@example.test`}, false, now(), now())`);
      await db.execute(sql`insert into vehicles (id, user_id, name, current_odometer, status, created_at, updated_at) values (${vehicleId}, ${userA}, 'DB test vehicle', 0, 'active', now(), now())`);

      await expectForeignKeyViolation(db.execute(sql`insert into routes (id, user_id, vehicle_id, name, status, km_manual_override, created_at, updated_at) values (${crypto.randomUUID()}, ${userB}, ${vehicleId}, 'Cross-tenant route', 'planned', false, now(), now())`));

      await db.execute(sql`insert into routes (id, user_id, vehicle_id, name, status, km_manual_override, created_at, updated_at) values (${routeId}, ${userA}, ${vehicleId}, 'DB test route', 'planned', false, now(), now())`);
      await expectForeignKeyViolation(db.execute(sql`insert into pois (id, user_id, route_id, name, status, category, lat, lng, created_at, updated_at) values (${crypto.randomUUID()}, ${userB}, ${routeId}, 'Cross-tenant POI', 'wishlist', 'test', 0, 0, now(), now())`));
    } finally {
      await db.execute(sql`delete from "user" where id in (${userA}, ${userB})`);
    }
  });

  it("sets only the POI route reference to null when its route is deleted", async () => {
    const userId = `db-test-${crypto.randomUUID()}`;
    const vehicleId = crypto.randomUUID();
    const routeId = crypto.randomUUID();
    const poiId = crypto.randomUUID();
    try {
      await db.execute(sql`insert into "user" (id, name, email, email_verified, created_at, updated_at) values (${userId}, 'DB test', ${`${userId}@example.test`}, false, now(), now())`);
      await db.execute(sql`insert into vehicles (id, user_id, name, current_odometer, status, created_at, updated_at) values (${vehicleId}, ${userId}, 'DB test vehicle', 0, 'active', now(), now())`);
      await db.execute(sql`insert into routes (id, user_id, vehicle_id, name, status, km_manual_override, created_at, updated_at) values (${routeId}, ${userId}, ${vehicleId}, 'DB test route', 'planned', false, now(), now())`);
      await db.execute(sql`insert into pois (id, user_id, route_id, name, status, category, lat, lng, created_at, updated_at) values (${poiId}, ${userId}, ${routeId}, 'DB test POI', 'wishlist', 'test', 0, 0, now(), now())`);
      await db.execute(sql`delete from routes where id = ${routeId}`);
      const result = await db.execute<{ route_id: string | null; user_id: string }>(sql`select route_id, user_id from pois where id = ${poiId}`);
      expect(result.rows[0]).toEqual({ route_id: null, user_id: userId });
    } finally {
      await db.execute(sql`delete from "user" where id = ${userId}`);
    }
  });
});
