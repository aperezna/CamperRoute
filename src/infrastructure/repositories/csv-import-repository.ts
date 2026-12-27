import { and, eq } from "drizzle-orm";
import { db as defaultDb } from "@/infrastructure/db";
import { routes, stages, vehicles } from "@/infrastructure/db/schema";
import type { CsvImportRepository } from "@/application/ports/csv-import";

type Database = typeof defaultDb;

export class ImportVehicleNotFoundError extends Error {
  readonly code = "IMPORT_VEHICLE_NOT_FOUND" as const;

  constructor() {
    super("Vehicle not found");
    this.name = "ImportVehicleNotFoundError";
  }
}

export class ImportGeocodingRequiredError extends Error {
  readonly code = "IMPORT_GEOCODING_REQUIRED" as const;

  constructor() {
    super("CSV import requires resolved coordinates");
    this.name = "ImportGeocodingRequiredError";
  }
}

export function createCsvImportRepository(database: Database = defaultDb): CsvImportRepository {
  return {
    async commit(userId, input) {
      return database.transaction(async (transaction) => {
        const [vehicle] = await transaction.select({ id: vehicles.id }).from(vehicles)
          .where(and(eq(vehicles.userId, userId), eq(vehicles.id, input.vehicleId)));
        if (!vehicle) throw new ImportVehicleNotFoundError();

        let stageCount = 0;
        for (const routeInput of input.routes) {
          const totalKm = routeInput.stages.reduce((total, stage) => total + stage.km, 0).toFixed(2);
          const [route] = await transaction.insert(routes).values({
            userId, vehicleId: input.vehicleId, name: routeInput.name, totalKm,
          }).returning({ id: routes.id });
          for (const stage of routeInput.stages) {
            if (stage.lat === undefined || stage.lng === undefined || stage.needsGeocoding) throw new ImportGeocodingRequiredError();
            await transaction.insert(stages).values({
              userId, routeId: route.id, orderIndex: stage.order, city: stage.city, country: stage.country,
              lat: stage.lat, lng: stage.lng, arrivalDate: stage.arrivalDate, nights: stage.nights ?? 0,
              stageKm: stage.km.toFixed(2), whatToSeeJson: stage.thingsToSee, overnightNote: stage.overnightType,
              observations: stage.observations,
            });
            stageCount += 1;
          }
        }
        return { routeCount: input.routes.length, stageCount };
      });
    },
  };
}
