import { and, asc, eq } from "drizzle-orm";
import { db as defaultDb } from "@/infrastructure/db";
import { expenses, pois, routes, stages, vehicles } from "@/infrastructure/db/schema";
import { RouteNotFoundError, RouteVehicleNotFoundError } from "@/application/ports/routes";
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
    async deleteWithSummary(userId, routeId, deletePois) {
      return database.transaction(async (transaction) => {
        const [route] = await transaction.select({ id: routes.id }).from(routes)
          .where(and(eq(routes.userId, userId), eq(routes.id, routeId)));
        if (!route) throw new RouteNotFoundError();
        const routeStages = await transaction.select({ id: stages.id }).from(stages)
          .where(and(eq(stages.userId, userId), eq(stages.routeId, routeId)));
        const routeExpenses = await transaction.select({ id: expenses.id }).from(expenses)
          .where(and(eq(expenses.userId, userId), eq(expenses.routeId, routeId)));
        const routePois = await transaction.select({ id: pois.id }).from(pois)
          .where(and(eq(pois.userId, userId), eq(pois.routeId, routeId)));
        if (deletePois) {
          await transaction.delete(pois).where(and(eq(pois.userId, userId), eq(pois.routeId, routeId)));
        } else {
          await transaction.update(pois).set({ routeId: null, stageId: null })
            .where(and(eq(pois.userId, userId), eq(pois.routeId, routeId)));
        }
        await transaction.delete(routes).where(and(eq(routes.userId, userId), eq(routes.id, routeId)));
        return {
          routeId, stageCount: routeStages.length, expenseCount: routeExpenses.length,
          poiCount: routePois.length, deletedPoiCount: deletePois ? routePois.length : 0,
        };
      });
    },
  };
}
