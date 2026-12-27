import { describe, expect, it, vi } from "vitest";
import { commitCsvImport, geocodeCsvImport, validateCsvImport } from "../../src/application/csv-import";
import { NominatimGeocoder } from "../../src/infrastructure/geocoding/nominatim-geocoder";

const header = "ruta_codigo,nombre_ruta,orden,ciudad,pais,km_etapa,fecha_llegada,noches,que_ver,tipo_pernocta,observaciones,lat,lng";

describe("CSV import use cases", () => {
  it("blocks invalid input before repository writes", () => {
    const result = validateCsvImport(`${header}\nR,Route,1,Madrid,ES,-1,,,,,,,`);
    expect(result.canCommit).toBe(false);
    expect(result.errors[0]).toMatchObject({ line: 2, column: "km_etapa" });
  });

  it("uses cache and marks unresolved geocoding before commit", async () => {
    const routes = validateCsvImport(`${header}\nR,Route,1,Madrid,ES,10,,,,,,,`).routes;
    const cache = { get: vi.fn().mockResolvedValue(null), set: vi.fn() };
    const geocoder = { geocode: vi.fn().mockResolvedValue({ status: "ambiguous", candidates: [] }) };
    const result = await geocodeCsvImport(routes, cache, geocoder);
    expect(geocoder.geocode).toHaveBeenCalledOnce();
    expect(result.canCommit).toBe(false);
    expect(result.unresolved).toEqual([{ city: "madrid", country: "es", status: "ambiguous" }]);
  });

  it("commits only fully geocoded routes", async () => {
    const repository = { commit: vi.fn().mockResolvedValue({ routeCount: 1, stageCount: 1 }) };
    const routes = validateCsvImport(`${header}\n${["R", "Route", "1", "Madrid", "ES", "10", "", "", "", "", "", "40", "-3"].join(",")}`).routes;
    await expect(commitCsvImport(repository, "user-1", "vehicle-1", routes)).resolves.toEqual({ routeCount: 1, stageCount: 1 });
    expect(repository.commit).toHaveBeenCalledWith("user-1", { vehicleId: "vehicle-1", routes });
  });

  it("serializes concurrent Nominatim calls and degrades HTTP failures", async () => {
    let now = 0;
    const sleep = vi.fn(async (milliseconds: number) => { now += milliseconds; });
    const fetcher = vi.fn().mockResolvedValue({ ok: false, json: async () => [] });
    const geocoder = new NominatimGeocoder("CamperRoute/1.0", { fetcher, now: () => now, sleep });
    await Promise.all([geocoder.geocode("Madrid", "ES"), geocoder.geocode("Toledo", "ES")]);
    expect(sleep).toHaveBeenCalledWith(1100);
    expect((await geocoder.geocode("Madrid", "ES")).status).toBe("not_found");
    expect(fetcher).toHaveBeenCalledTimes(3);
  });

  it("preserves explicit coordinates and degrades cache outages", async () => {
    const routes = validateCsvImport(`${header}\n${["R", "Route", "1", "Madrid", "ES", "10", "", "", "", "", "", "", ""].join(",")}\n${["R", "Route", "2", "Madrid", "ES", "20", "", "", "", "", "", "40", "-3"].join(",")}`).routes;
    const cache = { get: vi.fn().mockRejectedValue(new Error("cache unavailable")), set: vi.fn().mockRejectedValue(new Error("cache unavailable")) };
    const geocoder = { geocode: vi.fn().mockResolvedValue({ status: "resolved", lat: 41, lng: -4, candidates: [] }) };
    const result = await geocodeCsvImport(routes, cache, geocoder);
    expect(result.canCommit).toBe(true);
    expect(result.routes[0].stages[0]).toMatchObject({ lat: 41, lng: -4, needsGeocoding: false });
    expect(result.routes[0].stages[1]).toMatchObject({ lat: 40, lng: -3, needsGeocoding: false });
  });
});
