import { afterAll, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { db, pool } from "../../src/infrastructure/db";
import type { CsvRoute } from "../../src/domain/csv";
import { ImportGeocodingRequiredError, ImportVehicleNotFoundError, createCsvImportRepository } from "../../src/infrastructure/repositories/csv-import-repository";

const repository = createCsvImportRepository(db);
const routeInput: CsvRoute[] = [{
  code: "R-001", name: "Madrid loop", stages: [{
    order: 1, city: "Madrid", country: "ES", km: 120, lat: 40.4, lng: -3.7,
    thingsToSee: ["Museo"], needsGeocoding: false,
  }],
}];

afterAll(async () => { await pool.end(); });

describe("CSV import repository", () => {
  it("commits routes and stages atomically for the owning user", async () => {
    const userId = `csv-owner-${crypto.randomUUID()}`;
    try {
      await db.execute(sql`insert into "user" (id, name, email, email_verified, created_at, updated_at) values (${userId}, 'CSV Owner', ${`${userId}@example.test`}, false, now(), now())`);
      const vehicleResult = await db.execute<{ id: string }>(sql`insert into vehicles (user_id, name) values (${userId}, 'Camper') returning id`);
      const vehicle = vehicleResult.rows[0];
      await expect(repository.commit(userId, { vehicleId: vehicle.id, routes: routeInput })).resolves.toEqual({ routeCount: 1, stageCount: 1 });
      const rows = await db.execute<{ route_count: string; stage_count: string }>(sql`select (select count(*) from routes where user_id = ${userId})::text as route_count, (select count(*) from stages where user_id = ${userId})::text as stage_count`);
      expect(rows.rows[0]).toEqual({ route_count: "1", stage_count: "1" });
    } finally {
      await db.execute(sql`delete from "user" where id = ${userId}`);
    }
  });

  it("rejects another user's vehicle and leaves no import rows", async () => {
    const ownerId = `csv-owner-${crypto.randomUUID()}`;
    const attackerId = `csv-attacker-${crypto.randomUUID()}`;
    try {
      await db.execute(sql`insert into "user" (id, name, email, email_verified, created_at, updated_at) values (${ownerId}, 'Owner', ${`${ownerId}@example.test`}, false, now(), now()), (${attackerId}, 'Attacker', ${`${attackerId}@example.test`}, false, now(), now())`);
      const vehicleResult = await db.execute<{ id: string }>(sql`insert into vehicles (user_id, name) values (${ownerId}, 'Private Camper') returning id`);
      const vehicle = vehicleResult.rows[0];
      await expect(repository.commit(attackerId, { vehicleId: vehicle.id, routes: routeInput })).rejects.toBeInstanceOf(ImportVehicleNotFoundError);
      const rows = await db.execute(sql`select count(*) from routes where user_id = ${attackerId}`);
      expect(rows.rows[0].count).toBe("0");
    } finally {
      await db.execute(sql`delete from "user" where id in (${ownerId}, ${attackerId})`);
    }
  });

  it("rolls back all rows when a stage remains unresolved", async () => {
    const userId = `csv-rollback-${crypto.randomUUID()}`;
    const unresolved: CsvRoute[] = [{ ...routeInput[0], stages: [{ ...routeInput[0].stages[0], needsGeocoding: true }] }];
    try {
      await db.execute(sql`insert into "user" (id, name, email, email_verified, created_at, updated_at) values (${userId}, 'Rollback', ${`${userId}@example.test`}, false, now(), now())`);
      const vehicleResult = await db.execute<{ id: string }>(sql`insert into vehicles (user_id, name) values (${userId}, 'Camper') returning id`);
      const vehicle = vehicleResult.rows[0];
      await expect(repository.commit(userId, { vehicleId: vehicle.id, routes: unresolved })).rejects.toBeInstanceOf(ImportGeocodingRequiredError);
      const rows = await db.execute(sql`select count(*) from routes where user_id = ${userId}`);
      expect(rows.rows[0].count).toBe("0");
    } finally {
      await db.execute(sql`delete from "user" where id = ${userId}`);
    }
  });
});
