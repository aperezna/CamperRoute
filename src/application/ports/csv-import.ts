import type { CsvParseResult, CsvRoute } from "@/domain/csv";

export type GeocodingCandidate = { lat: number; lng: number; displayName: string };
export type GeocodingResult =
  | { status: "resolved"; lat: number; lng: number; candidates: GeocodingCandidate[] }
  | { status: "ambiguous" | "not_found"; candidates: GeocodingCandidate[] };

export type GeocodingCacheRepository = {
  get: (city: string, country: string) => Promise<GeocodingResult | null>;
  set: (city: string, country: string, result: GeocodingResult) => Promise<void>;
};

export type Geocoder = {
  geocode: (city: string, country: string) => Promise<GeocodingResult>;
};

export type CsvImportPreview = CsvParseResult & { canCommit: boolean };
export type CsvGeocodingPreview = {
  routes: CsvRoute[];
  unresolved: Array<{ city: string; country: string; status: "ambiguous" | "not_found" }>;
  canCommit: boolean;
};

export type CsvImportRepository = {
  commit: (userId: string, input: { vehicleId: string; routes: CsvRoute[] }) => Promise<{ routeCount: number; stageCount: number }>;
};
