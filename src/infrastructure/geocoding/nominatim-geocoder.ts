import type { Geocoder, GeocodingCandidate, GeocodingResult } from "@/application/ports/csv-import";

type NominatimRow = { lat?: string; lon?: string; display_name?: string };
type NominatimDependencies = {
  fetcher?: typeof fetch;
  now?: () => number;
  sleep?: (milliseconds: number) => Promise<void>;
};

const MIN_INTERVAL_MS = 1100;
const REQUEST_TIMEOUT_MS = 5000;

export class NominatimGeocoder implements Geocoder {
  private lastRequestAt: number | null = null;
  private queue: Promise<void> = Promise.resolve();
  private readonly fetcher: typeof fetch;
  private readonly now: () => number;
  private readonly sleep: (milliseconds: number) => Promise<void>;

  constructor(private readonly userAgent: string, dependencies: NominatimDependencies = {}) {
    this.fetcher = dependencies.fetcher ?? fetch;
    this.now = dependencies.now ?? Date.now;
    this.sleep = dependencies.sleep ?? ((milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds)));
  }

  async geocode(city: string, country: string): Promise<GeocodingResult> {
    const request = this.queue.then(() => this.performGeocode(city, country));
    this.queue = request.then(() => undefined, () => undefined);
    return request;
  }

  private async performGeocode(city: string, country: string): Promise<GeocodingResult> {
    const currentTime = this.now();
    const wait = this.lastRequestAt === null ? 0 : MIN_INTERVAL_MS - (currentTime - this.lastRequestAt);
    if (this.lastRequestAt !== null && wait > 0) await this.sleep(wait);
    this.lastRequestAt = this.now();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      const url = new URL("https://nominatim.openstreetmap.org/search");
      url.searchParams.set("city", city);
      url.searchParams.set("country", country);
      url.searchParams.set("format", "jsonv2");
      url.searchParams.set("limit", "5");
      const response = await this.fetcher(url, { headers: { "User-Agent": this.userAgent }, signal: controller.signal });
      if (!response.ok) return { status: "not_found", candidates: [] };
      const rows = await response.json() as NominatimRow[];
      const candidates = rows.flatMap((row): GeocodingCandidate[] => {
        const lat = Number(row.lat); const lng = Number(row.lon);
        return Number.isFinite(lat) && Number.isFinite(lng) ? [{ lat, lng, displayName: row.display_name ?? `${city}, ${country}` }] : [];
      });
      return candidates.length === 1 ? { status: "resolved", ...candidates[0], candidates } : { status: candidates.length ? "ambiguous" : "not_found", candidates };
    } catch {
      return { status: "not_found", candidates: [] };
    } finally {
      clearTimeout(timeout);
    }
  }
}
