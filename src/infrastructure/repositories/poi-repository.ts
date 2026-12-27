import { and, asc, eq } from "drizzle-orm";
import { db as defaultDb } from "@/infrastructure/db";
import { pois, routes, stages } from "@/infrastructure/db/schema";
import {
  PoiAssociationNotFoundError,
  PoiNotFoundError,
  PoiValidationError,
  type CreatePoiInput,
  type Poi,
  type PoiRepository,
  type PoiStatus,
  type PoiVerdict,
  type UpdatePoiInput,
} from "@/application/ports/pois";

type Database = typeof defaultDb;

type PoiRow = typeof pois.$inferSelect;

function validate(input: CreatePoiInput | UpdatePoiInput): void {
  if (input.name !== undefined && !input.name.trim()) throw new PoiValidationError("POI name is required");
  if (input.category !== undefined && !input.category.trim()) throw new PoiValidationError("POI category is required");
  if (input.status !== undefined && !(["visited", "wishlist"] as PoiStatus[]).includes(input.status)) {
    throw new PoiValidationError("Invalid POI status");
  }
  if (input.verdict !== undefined && input.verdict !== null && !(["would_return", "neutral", "avoid"] as PoiVerdict[]).includes(input.verdict)) {
    throw new PoiValidationError("Invalid POI verdict");
  }
  if (input.rating !== undefined && input.rating !== null) {
    const rating = Number(input.rating);
    if (!Number.isFinite(rating) || rating < 1 || rating > 5) throw new PoiValidationError("POI rating must be between 1 and 5");
  }
  if (input.lat !== undefined && (!Number.isFinite(input.lat) || input.lat < -90 || input.lat > 90)) throw new PoiValidationError("Invalid POI latitude");
  if (input.lng !== undefined && (!Number.isFinite(input.lng) || input.lng < -180 || input.lng > 180)) throw new PoiValidationError("Invalid POI longitude");
}

function toPoi(row: PoiRow): Poi {
  return {
    id: row.id, userId: row.userId, routeId: row.routeId, stageId: row.stageId,
    name: row.name, status: row.status, category: row.category, lat: row.lat, lng: row.lng,
    city: row.city, country: row.country, rating: row.rating, verdict: row.verdict,
    observations: row.observations, tags: row.tagsJson, externalLinks: row.externalLinksJson,
  };
}

async function assertAssociations(database: Database, userId: string, routeId: string | null | undefined, stageId: string | null | undefined): Promise<void> {
  if (routeId) {
    const [route] = await database.select({ id: routes.id }).from(routes)
      .where(and(eq(routes.userId, userId), eq(routes.id, routeId)));
    if (!route) throw new PoiAssociationNotFoundError();
  }
  if (stageId) {
    const [stage] = await database.select({ id: stages.id, routeId: stages.routeId }).from(stages)
      .where(and(eq(stages.userId, userId), eq(stages.id, stageId)));
    if (!stage || (routeId && stage.routeId !== routeId)) throw new PoiAssociationNotFoundError();
  }
}

export function createPoiRepository(database: Database = defaultDb): PoiRepository {
  return {
    async listByUser(userId, status) {
      const conditions = status
        ? and(eq(pois.userId, userId), eq(pois.status, status))
        : eq(pois.userId, userId);
      const rows = await database.select().from(pois).where(conditions).orderBy(asc(pois.createdAt));
      return rows.map(toPoi);
    },
    async create(userId, input) {
      validate(input);
      await assertAssociations(database, userId, input.routeId, input.stageId);
      const [row] = await database.insert(pois).values({
        userId, routeId: input.routeId ?? null, stageId: input.stageId ?? null,
        name: input.name, status: input.status, category: input.category, lat: input.lat, lng: input.lng,
        city: input.city ?? null, country: input.country ?? null, rating: input.rating ?? null,
        verdict: input.verdict ?? null, observations: input.observations ?? null,
        tagsJson: input.tags, externalLinksJson: input.externalLinks,
      }).returning();
      return toPoi(row);
    },
    async update(userId, poiId, input) {
      validate(input);
      const [existing] = await database.select().from(pois).where(and(eq(pois.userId, userId), eq(pois.id, poiId)));
      if (!existing) throw new PoiNotFoundError();
      const routeId = input.routeId === undefined ? existing.routeId : input.routeId;
      const stageId = input.stageId === undefined ? existing.stageId : input.stageId;
      await assertAssociations(database, userId, routeId, stageId);
      const [row] = await database.update(pois).set({
        ...(input.routeId !== undefined ? { routeId: input.routeId } : {}),
        ...(input.stageId !== undefined ? { stageId: input.stageId } : {}),
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
        ...(input.category !== undefined ? { category: input.category } : {}),
        ...(input.lat !== undefined ? { lat: input.lat } : {}),
        ...(input.lng !== undefined ? { lng: input.lng } : {}),
        ...(input.city !== undefined ? { city: input.city } : {}),
        ...(input.country !== undefined ? { country: input.country } : {}),
        ...(input.rating !== undefined ? { rating: input.rating } : {}),
        ...(input.verdict !== undefined ? { verdict: input.verdict } : {}),
        ...(input.observations !== undefined ? { observations: input.observations } : {}),
        ...(input.tags !== undefined ? { tagsJson: input.tags } : {}),
        ...(input.externalLinks !== undefined ? { externalLinksJson: input.externalLinks } : {}),
        updatedAt: new Date(),
      }).where(and(eq(pois.userId, userId), eq(pois.id, poiId))).returning();
      return toPoi(row);
    },
    async delete(userId, poiId) {
      const deleted = await database.delete(pois).where(and(eq(pois.userId, userId), eq(pois.id, poiId))).returning({ id: pois.id });
      if (!deleted[0]) throw new PoiNotFoundError();
    },
  };
}
