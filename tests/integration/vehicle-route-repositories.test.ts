import { afterAll, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { db, pool } from "../../src/infrastructure/db";
import { RouteVehicleNotFoundError } from "../../src/application/ports/routes";
import { createRouteRepository } from "../../src/infrastructure/repositories/route-repository";
import { createVehicleRepository } from "../../src/infrastructure/repositories/vehicle-repository";

const vehicleRepository = createVehicleRepository(db);
const routeRepository = createRouteRepository(db);

afterAll(async () => {
  await pool.end();
});

describe("vehicle and route repositories", () => {
  it("lists only records owned by the requested user", async () => {
    const userA = `repository-a-${crypto.randomUUID()}`;
    const userB = `repository-b-${crypto.randomUUID()}`;
    try {
      await db.execute(sql`insert into "user" (id, name, email, email_verified, created_at, updated_at) values (${userA}, 'Repository A', ${`${userA}@example.test`}, false, now(), now()), (${userB}, 'Repository B', ${`${userB}@example.test`}, false, now(), now())`);
      const vehicle = await vehicleRepository.create(userA, { name: "Camper A" });
      await routeRepository.create(userA, { vehicleId: vehicle.id, name: "Route A" });

      await expect(vehicleRepository.listByUser(userB)).resolves.toEqual([]);
      await expect(routeRepository.listByUser(userB)).resolves.toEqual([]);
      await expect(vehicleRepository.listByUser(userA)).resolves.toEqual([vehicle]);
    } finally {
      await db.execute(sql`delete from "user" where id in (${userA}, ${userB})`);
    }
  });

  it("rejects creating a route for another user's vehicle", async () => {
    const ownerId = `repository-owner-${crypto.randomUUID()}`;
    const attackerId = `repository-attacker-${crypto.randomUUID()}`;
    try {
      await db.execute(sql`insert into "user" (id, name, email, email_verified, created_at, updated_at) values (${ownerId}, 'Owner', ${`${ownerId}@example.test`}, false, now(), now()), (${attackerId}, 'Attacker', ${`${attackerId}@example.test`}, false, now(), now())`);
      const vehicle = await vehicleRepository.create(ownerId, { name: "Private Camper" });

      await expect(routeRepository.create(attackerId, { vehicleId: vehicle.id, name: "Unauthorized route" }))
        .rejects.toBeInstanceOf(RouteVehicleNotFoundError);
      await expect(routeRepository.listByUser(attackerId)).resolves.toEqual([]);
    } finally {
      await db.execute(sql`delete from "user" where id in (${ownerId}, ${attackerId})`);
    }
  });
});
