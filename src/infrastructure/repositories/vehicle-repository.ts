import { asc, eq } from "drizzle-orm";
import { db as defaultDb } from "@/infrastructure/db";
import { vehicles } from "@/infrastructure/db/schema";
import type { CreateVehicleInput, Vehicle, VehicleRepository } from "@/application/ports/vehicles";

type Database = typeof defaultDb;

function toVehicle(row: { id: string; userId: string; name: string }): Vehicle {
  return { id: row.id, userId: row.userId, name: row.name };
}

export function createVehicleRepository(database: Database = defaultDb): VehicleRepository {
  return {
    async listByUser(userId) {
      const rows = await database
        .select({ id: vehicles.id, userId: vehicles.userId, name: vehicles.name })
        .from(vehicles)
        .where(eq(vehicles.userId, userId))
        .orderBy(asc(vehicles.createdAt));
      return rows.map(toVehicle);
    },
    async create(userId: string, input: CreateVehicleInput) {
      const [row] = await database
        .insert(vehicles)
        .values({ userId, name: input.name })
        .returning({ id: vehicles.id, userId: vehicles.userId, name: vehicles.name });
      return toVehicle(row);
    },
  };
}
