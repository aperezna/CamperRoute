import { and, asc, desc, eq, sql } from "drizzle-orm";
import { db as defaultDb } from "@/infrastructure/db";
import { routes, stages } from "@/infrastructure/db/schema";
import {
  InvalidStageOrderError,
  StageNotFoundError,
  StageRouteNotFoundError,
  type CreateStageInput,
  type Stage,
  type StageRepository,
  type UpdateStageInput,
} from "@/application/ports/stages";

type Database = typeof defaultDb;
type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

type StageRow = {
  id: string;
  userId: string;
  routeId: string;
  orderIndex: number;
  city: string;
  country: string;
  lat: number;
  lng: number;
  stageKm: string;
};

function toStage(row: StageRow): Stage {
  return row;
}

const stageSelection = {
  id: stages.id,
  userId: stages.userId,
  routeId: stages.routeId,
  orderIndex: stages.orderIndex,
  city: stages.city,
  country: stages.country,
  lat: stages.lat,
  lng: stages.lng,
  stageKm: stages.stageKm,
};

async function recalculateRouteTotal(transaction: Transaction, userId: string, routeId: string): Promise<void> {
  const lockedRoute = await transaction.execute<{ km_manual_override: boolean }>(sql`
    select km_manual_override from ${routes}
    where ${routes.userId} = ${userId} and ${routes.id} = ${routeId}
    for update
  `);
  if (!lockedRoute.rows[0] || lockedRoute.rows[0].km_manual_override) return;

  await transaction.update(routes).set({
    totalKm: sql<string>`coalesce((select sum(${stages.stageKm}) from ${stages} where ${stages.userId} = ${userId} and ${stages.routeId} = ${routeId}), 0)`,
  }).where(and(eq(routes.userId, userId), eq(routes.id, routeId)));
}

export function createStageRepository(database: Database = defaultDb): StageRepository {
  return {
    async listByRoute(userId, routeId) {
      const rows = await database.select(stageSelection).from(stages)
        .where(and(eq(stages.userId, userId), eq(stages.routeId, routeId)))
        .orderBy(asc(stages.orderIndex), asc(stages.id));
      return rows.map(toStage);
    },
    async create(userId, routeId, input: CreateStageInput) {
      return database.transaction(async (transaction) => {
        const [route] = await transaction.select({ id: routes.id }).from(routes)
          .where(and(eq(routes.userId, userId), eq(routes.id, routeId)));
        if (!route) throw new StageRouteNotFoundError();
        const [last] = await transaction.select({ orderIndex: stages.orderIndex }).from(stages)
          .where(and(eq(stages.userId, userId), eq(stages.routeId, routeId)))
          .orderBy(desc(stages.orderIndex)).limit(1);
        const [row] = await transaction.insert(stages).values({
          userId, routeId, orderIndex: (last?.orderIndex ?? 0) + 1, ...input,
        }).returning(stageSelection);
        await recalculateRouteTotal(transaction, userId, routeId);
        return toStage(row);
      });
    },
    async update(userId, routeId, stageId, input: UpdateStageInput) {
      return database.transaction(async (transaction) => {
        const [row] = await transaction.update(stages).set(input)
          .where(and(eq(stages.userId, userId), eq(stages.routeId, routeId), eq(stages.id, stageId)))
          .returning(stageSelection);
        if (!row) throw new StageNotFoundError();
        await recalculateRouteTotal(transaction, userId, routeId);
        return toStage(row);
      });
    },
    async reorder(userId, routeId, stageId, orderIndex) {
      return database.transaction(async (transaction) => {
        const rows = await transaction.select(stageSelection).from(stages)
          .where(and(eq(stages.userId, userId), eq(stages.routeId, routeId)))
          .orderBy(asc(stages.orderIndex), asc(stages.id));
        const currentIndex = rows.findIndex((stage) => stage.id === stageId);
        if (currentIndex < 0) throw new StageNotFoundError();
        if (orderIndex < 1 || orderIndex > rows.length) throw new InvalidStageOrderError();
        const [moved] = rows.splice(currentIndex, 1);
        rows.splice(orderIndex - 1, 0, moved);
        for (const [index, stage] of rows.entries()) {
          await transaction.update(stages).set({ orderIndex: index + 1 })
            .where(and(eq(stages.userId, userId), eq(stages.routeId, routeId), eq(stages.id, stage.id)));
        }
        return rows.map((stage, index) => ({ ...stage, orderIndex: index + 1 }));
      });
    },
  };
}
