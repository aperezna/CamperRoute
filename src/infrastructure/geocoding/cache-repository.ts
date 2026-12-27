import { and, eq } from "drizzle-orm";
import { db as defaultDb } from "@/infrastructure/db";
import { geocodingCache } from "@/infrastructure/db/schema";
import type { GeocodingCacheRepository, GeocodingResult } from "@/application/ports/csv-import";

type CacheDb = Pick<typeof defaultDb, "select" | "insert">;

const normalize = (value: string) => value.trim().toLocaleLowerCase();

export class DrizzleGeocodingCacheRepository implements GeocodingCacheRepository {
  constructor(private readonly database: CacheDb = defaultDb) {}

  async get(city: string, country: string): Promise<GeocodingResult | null> {
    const [row] = await this.database.select().from(geocodingCache).where(and(
      eq(geocodingCache.cityNorm, normalize(city)),
      eq(geocodingCache.countryNorm, normalize(country)),
    ));
    if (!row) return null;
    const candidates = (row.candidatesJson as GeocodingResult["candidates"]) ?? [];
    if (row.status === "resolved" && row.lat !== null && row.lng !== null) {
      return { status: "resolved", lat: row.lat, lng: row.lng, candidates };
    }
    if (row.status === "resolved") return null;
    return { status: row.status, candidates };
  }

  async set(city: string, country: string, result: GeocodingResult): Promise<void> {
    await this.database.insert(geocodingCache).values({
      cityNorm: normalize(city), countryNorm: normalize(country), status: result.status,
      lat: result.status === "resolved" ? result.lat : null,
      lng: result.status === "resolved" ? result.lng : null,
      candidatesJson: result.candidates,
    }).onConflictDoUpdate({
      target: [geocodingCache.cityNorm, geocodingCache.countryNorm],
      set: {
        status: result.status,
        lat: result.status === "resolved" ? result.lat : null,
        lng: result.status === "resolved" ? result.lng : null,
        candidatesJson: result.candidates,
        updatedAt: new Date(),
      },
    });
  }
}
