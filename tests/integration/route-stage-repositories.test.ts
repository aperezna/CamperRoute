import { afterAll, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { db, pool } from "../../src/infrastructure/db";
import { createVehicleRepository } from "../../src/infrastructure/repositories/vehicle-repository";
import { createRouteRepository } from "../../src/infrastructure/repositories/route-repository";
import { createStageRepository } from "../../src/infrastructure/repositories/stage-repository";

const vehicleRepository = createVehicleRepository(db);
const routeRepository = createRouteRepository(db);
const stageRepository = createStageRepository(db);

const insertUser = async (id: string) => db.execute(sql`insert into "user" (id, name, email, email_verified, created_at, updated_at) values (${id}, 'D2 user', ${`${id}@example.test`}, false, now(), now())`);

afterAll(async () => pool.end());

describe("route stages and safe deletion", () => {
  it("recalculates total kilometers and renormalizes stage order", async () => {
    const userId = `d2-stage-${crypto.randomUUID()}`;
    try {
      await insertUser(userId);
      const vehicle = await vehicleRepository.create(userId, { name: "D2 camper" });
      const route = await routeRepository.create(userId, { vehicleId: vehicle.id, name: "D2 route" });
      await stageRepository.create(userId, route.id, { city: "A", country: "AR", lat: 0, lng: 0, stageKm: "250" });
      const second = await stageRepository.create(userId, route.id, { city: "B", country: "AR", lat: 1, lng: 1, stageKm: "180" });
      await stageRepository.create(userId, route.id, { city: "C", country: "AR", lat: 2, lng: 2, stageKm: "320" });

      await stageRepository.update(userId, route.id, second.id, { stageKm: "200" });
      const total = await db.execute<{ total_km: string }>(sql`select total_km from routes where id = ${route.id} and user_id = ${userId}`);
      expect(total.rows[0].total_km).toBe("770");

      const stages = await stageRepository.listByRoute(userId, route.id);
      const reordered = await stageRepository.reorder(userId, route.id, stages[2].id, 1);
      expect(reordered.map((item) => item.orderIndex)).toEqual([1, 2, 3]);
      expect(reordered[0].city).toBe("C");
    } finally {
      await db.execute(sql`delete from "user" where id = ${userId}`);
    }
  });

  it("unlinks route POIs by default and deletes all route dependents transactionally when requested", async () => {
    const userId = `d2-delete-${crypto.randomUUID()}`;
    try {
      await insertUser(userId);
      const vehicle = await vehicleRepository.create(userId, { name: "D2 delete camper" });
      const route = await routeRepository.create(userId, { vehicleId: vehicle.id, name: "Delete route" });
      const stage = await stageRepository.create(userId, route.id, { city: "A", country: "AR", lat: 0, lng: 0, stageKm: "10" });
      await db.execute(sql`insert into expenses (user_id, route_id, expense_date, concept, category, amount_eur, created_at, updated_at) values (${userId}, ${route.id}, current_date, 'Fuel', 'fuel', 10, now(), now())`);
      const poiId = crypto.randomUUID();
      await db.execute(sql`insert into pois (id, user_id, route_id, stage_id, name, status, category, lat, lng, created_at, updated_at) values (${poiId}, ${userId}, ${route.id}, ${stage.id}, 'Keep POI', 'wishlist', 'test', 0, 0, now(), now())`);

      const summary = await routeRepository.deleteWithSummary(userId, route.id, false);
      expect(summary).toMatchObject({ stageCount: 1, expenseCount: 1, poiCount: 1, deletedPoiCount: 0 });
      const poi = await db.execute<{ route_id: string | null; stage_id: string | null }>(sql`select route_id, stage_id from pois where id = ${poiId}`);
      expect(poi.rows[0]).toEqual({ route_id: null, stage_id: null });

      const route2 = await routeRepository.create(userId, { vehicleId: vehicle.id, name: "Delete POIs route" });
      const poi2 = crypto.randomUUID();
      await db.execute(sql`insert into pois (id, user_id, route_id, name, status, category, lat, lng, created_at, updated_at) values (${poi2}, ${userId}, ${route2.id}, 'Delete POI', 'wishlist', 'test', 0, 0, now(), now())`);
      await routeRepository.deleteWithSummary(userId, route2.id, true);
      const deleted = await db.execute(sql`select id from pois where id = ${poi2}`);
      expect(deleted.rows).toHaveLength(0);
    } finally {
      await db.execute(sql`delete from "user" where id = ${userId}`);
    }
  });
});
