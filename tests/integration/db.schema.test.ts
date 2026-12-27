import { describe, expect, it } from "vitest";
import { getTableConfig } from "drizzle-orm/pg-core";
import { pool } from "../../src/infrastructure/db";
import {
  account,
  expenses,
  geocodingCache,
  maintenanceAlerts,
  maintenanceLogs,
  pois,
  routes,
  session,
  stages,
  user,
  vehicles,
  verification,
} from "../../src/infrastructure/db/schema";

const tables = [
  user,
  session,
  account,
  verification,
  vehicles,
  routes,
  stages,
  pois,
  expenses,
  maintenanceLogs,
  maintenanceAlerts,
  geocodingCache,
];

describe("PostgreSQL Drizzle schema", () => {
  it("defines the Better Auth and domain tables", () => {
    expect(tables.map((table) => getTableConfig(table).name)).toEqual([
      "user",
      "session",
      "account",
      "verification",
      "vehicles",
      "routes",
      "stages",
      "pois",
      "expenses",
      "maintenance_logs",
      "maintenance_alerts",
      "geocoding_cache",
    ]);
    expect(user.id.dataType).toBe("string");
    expect(session.userId.dataType).toBe("string");
    expect(routes.id.hasDefault).toBe(true);
    expect(geocodingCache.cityNorm.dataType).toBe("string");
  });

  it("declares the required compound and unique indexes", () => {
    expect(getTableConfig(vehicles).indexes.map(({ config }) => config.name)).toContain("vehicles_user_status_idx");
    expect(getTableConfig(routes).indexes.map(({ config }) => config.name)).toContain("routes_user_vehicle_start_idx");
    expect(getTableConfig(stages).indexes.map(({ config }) => config.name)).toContain("stages_route_order_idx");
    expect(getTableConfig(pois).indexes.map(({ config }) => config.name)).toContain("pois_user_status_category_idx");
    expect(getTableConfig(expenses).indexes.map(({ config }) => config.name)).toContain("expenses_user_route_date_idx");
    expect(getTableConfig(maintenanceLogs).indexes.map(({ config }) => config.name)).toContain("maintenance_logs_user_vehicle_date_idx");
    expect(getTableConfig(maintenanceAlerts).indexes.map(({ config }) => config.name)).toContain("maintenance_alerts_user_vehicle_active_idx");
    expect(getTableConfig(geocodingCache).indexes.map(({ config }) => config.name)).toContain("geocoding_cache_city_country_uq");
  });

  it("uses bounded pool and statement timeouts", () => {
    expect(pool.options.max).toBeGreaterThan(0);
    expect(pool.options.connectionTimeoutMillis).toBeGreaterThan(0);
    expect(pool.options.idleTimeoutMillis).toBeGreaterThan(0);
    expect(pool.options.statement_timeout).toBeGreaterThan(0);
  });
});
