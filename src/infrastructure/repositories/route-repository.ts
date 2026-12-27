import { and, asc, eq } from "drizzle-orm";
import { db as defaultDb } from "@/infrastructure/db";
import { routes, vehicles } from "@/infrastructure/db/schema";
import { RouteVehicleNotFoundError } from "@/application/ports/routes";
import type { CreateRouteInput, Route, RouteRepository } from "@/application/ports/routes";

type Database = typeof defaultDb;

function toRoute(row: { id: string; userId: string; vehicleId: string; name: string }): Route {
  return { id: row.id, userId: row.userId, vehicleId: row.vehicleId, name: row.name };
}

export function createRouteRepository(database: Database = defaultDb): RouteRepository {
  return {
    async listByUser(userId) {
      const rows = await database
        .select({ id: routes.id, userId: routes.userId, vehicleId: routes.vehicleId, name: routes.name })
        .from(routes)
        .where(eq(routes.userId, userId))
        .orderBy(asc(routes.createdAt));
      return rows.map(toRoute);
    },
    async create(userId: string, input: CreateRouteInput) {
      const [ownedVehicle] = await database
        .select({ id: vehicles.id })
        .from(vehicles)
        .where(and(eq(vehicles.userId, userId), eq(vehicles.id, input.vehicleId)));
      if (!ownedVehicle) throw new RouteVehicleNotFoundError();

      const [row] = await database
        .insert(routes)
        .values({ userId, vehicleId: input.vehicleId, name: input.name })
        .returning({ id: routes.id, userId: routes.userId, vehicleId: routes.vehicleId, name: routes.name });
      return toRoute(row);
    },
  };
}
