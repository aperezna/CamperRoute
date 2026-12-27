import { afterAll, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { db, pool } from "../../src/infrastructure/db";
import { PoiAssociationNotFoundError, PoiValidationError } from "../../src/application/ports/pois";
import { createPoiRepository } from "../../src/infrastructure/repositories/poi-repository";
import { createRouteRepository } from "../../src/infrastructure/repositories/route-repository";
import { createVehicleRepository } from "../../src/infrastructure/repositories/vehicle-repository";

const poiRepository = createPoiRepository(db);
const vehicleRepository = createVehicleRepository(db);
const routeRepository = createRouteRepository(db);

afterAll(async () => { await pool.end(); });

describe("POI repository", () => {
  it("creates, filters, updates and deletes wishlist POIs", async () => {
    const userId = `poi-crud-${crypto.randomUUID()}`;
    try {
      await db.execute(sql`insert into "user" (id, name, email, email_verified, created_at, updated_at) values (${userId}, 'POI User', ${`${userId}@example.test`}, false, now(), now())`);
      const created = await poiRepository.create(userId, { name: "National Park", status: "wishlist", category: "nature", lat: -34.6, lng: -58.4, rating: "5", verdict: "would_return" });
      expect(created.status).toBe("wishlist");
      expect(created.rating).toBe("5");
      await expect(poiRepository.listByUser(userId, "wishlist")).resolves.toHaveLength(1);
      const updated = await poiRepository.update(userId, created.id, { status: "visited", observations: "Great stop" });
      expect(updated.status).toBe("visited");
      expect(updated.observations).toBe("Great stop");
      await poiRepository.delete(userId, created.id);
      await expect(poiRepository.listByUser(userId)).resolves.toEqual([]);
    } finally {
      await db.execute(sql`delete from "user" where id = ${userId}`);
    }
  });

  it("does not expose another tenant's POI and rejects cross-tenant associations", async () => {
    const ownerId = `poi-owner-${crypto.randomUUID()}`;
    const attackerId = `poi-attacker-${crypto.randomUUID()}`;
    try {
      await db.execute(sql`insert into "user" (id, name, email, email_verified, created_at, updated_at) values (${ownerId}, 'Owner', ${`${ownerId}@example.test`}, false, now(), now()), (${attackerId}, 'Attacker', ${`${attackerId}@example.test`}, false, now(), now())`);
      const vehicle = await vehicleRepository.create(ownerId, { name: "Camper" });
      const route = await routeRepository.create(ownerId, { vehicleId: vehicle.id, name: "Private route" });
      await expect(poiRepository.create(attackerId, { routeId: route.id, name: "IDOR", status: "wishlist", category: "test", lat: 0, lng: 0 })).rejects.toBeInstanceOf(PoiAssociationNotFoundError);
      await expect(poiRepository.listByUser(attackerId)).resolves.toEqual([]);
      const ownerPoi = await poiRepository.create(ownerId, { name: "Private POI", status: "visited", category: "test", lat: 0, lng: 0 });
      await expect(poiRepository.update(attackerId, ownerPoi.id, { name: "hacked" })).rejects.toThrow("POI not found");
      await expect(poiRepository.delete(attackerId, ownerPoi.id)).rejects.toThrow("POI not found");
    } finally {
      await db.execute(sql`delete from "user" where id in (${ownerId}, ${attackerId})`);
    }
  });

  it("rejects invalid rating and coordinates without persisting a row", async () => {
    const userId = `poi-invalid-${crypto.randomUUID()}`;
    try {
      await db.execute(sql`insert into "user" (id, name, email, email_verified, created_at, updated_at) values (${userId}, 'POI User', ${`${userId}@example.test`}, false, now(), now())`);
      await expect(poiRepository.create(userId, { name: "Bad", status: "wishlist", category: "test", lat: 0, lng: 0, rating: "6" })).rejects.toBeInstanceOf(PoiValidationError);
      await expect(poiRepository.create(userId, { name: "Bad", status: "wishlist", category: "test", lat: 91, lng: 0 })).rejects.toBeInstanceOf(PoiValidationError);
      await expect(poiRepository.listByUser(userId)).resolves.toEqual([]);
    } finally {
      await db.execute(sql`delete from "user" where id = ${userId}`);
    }
  });
});
