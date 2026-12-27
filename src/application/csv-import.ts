import { normalizeCsv, type CsvRoute } from "@/domain/csv";
import type {
  CsvGeocodingPreview,
  CsvImportPreview,
  CsvImportRepository,
  Geocoder,
  GeocodingCacheRepository,
} from "./ports/csv-import";

export function validateCsvImport(input: string | Uint8Array): CsvImportPreview {
  const parsed = normalizeCsv(input);
  return { ...parsed, canCommit: parsed.errors.length === 0 };
}

const normalize = (value: string) => value.trim().toLocaleLowerCase();

export async function geocodeCsvImport(
  routes: CsvRoute[],
  cache: GeocodingCacheRepository,
  geocoder: Geocoder,
): Promise<CsvGeocodingPreview> {
  const result = structuredClone(routes);
  const unresolved: CsvGeocodingPreview["unresolved"] = [];
  const seen = new Set<string>();

  for (const route of result) {
    for (const stage of route.stages) {
      if (!stage.needsGeocoding) continue;
      const city = normalize(stage.city);
      const country = normalize(stage.country);
      const key = `${city}|${country}`;
      if (seen.has(key)) continue;
      seen.add(key);
      let cached: Awaited<ReturnType<GeocodingCacheRepository["get"]>> = null;
      try { cached = await cache.get(city, country); } catch { /* degrade to geocoder/manual resolution */ }
      const geocoding = cached ?? await geocoder.geocode(city, country);
      if (!cached) {
        try { await cache.set(city, country, geocoding); } catch { /* cache outage must not abort the preview */ }
      }
      for (const targetRoute of result) {
        for (const target of targetRoute.stages) {
          if (!target.needsGeocoding || normalize(target.city) !== city || normalize(target.country) !== country) continue;
          if (geocoding.status === "resolved") {
            target.lat = geocoding.lat;
            target.lng = geocoding.lng;
            target.needsGeocoding = false;
          }
        }
      }
      if (geocoding.status !== "resolved") unresolved.push({ city, country, status: geocoding.status });
    }
  }
  return { routes: result, unresolved, canCommit: unresolved.length === 0 };
}

export async function commitCsvImport(
  repository: CsvImportRepository,
  userId: string,
  vehicleId: string,
  routes: CsvRoute[],
): Promise<{ routeCount: number; stageCount: number }> {
  if (!routes.length || routes.some((route) => route.stages.some((stage) => stage.needsGeocoding))) {
    throw new Error("CSV import requires resolved geocoding");
  }
  return repository.commit(userId, { vehicleId, routes });
}
