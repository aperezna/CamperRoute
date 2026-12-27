import {
  boolean,
  date,
  doublePrecision,
  foreignKey,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
};

export const user = pgTable("user", {
  id: text("id").primaryKey(), name: text("name").notNull(), email: text("email").notNull(),
  emailVerified: boolean("email_verified").default(false).notNull(), image: text("image"),
  ...timestamps,
}, (table) => [uniqueIndex("user_email_uq").on(table.email)]);

export const session = pgTable("session", {
  id: text("id").primaryKey(), expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  token: text("token").notNull(), ipAddress: text("ip_address"), userAgent: text("user_agent"),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }), ...timestamps,
}, (table) => [uniqueIndex("session_token_uq").on(table.token), index("session_user_idx").on(table.userId)]);

export const account = pgTable("account", {
  id: text("id").primaryKey(), accountId: text("account_id").notNull(), providerId: text("provider_id").notNull(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"), refreshToken: text("refresh_token"), idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
  scope: text("scope"), password: text("password"), ...timestamps,
}, (table) => [index("account_user_idx").on(table.userId)]);

export const verification = pgTable("verification", {
  id: text("id").primaryKey(), identifier: text("identifier").notNull(), value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(), ...timestamps,
});

export const vehicleStatus = pgEnum("vehicle_status", ["active", "archived"]);
export const routeStatus = pgEnum("route_status", ["planned", "in_progress", "completed"]);
export const poiStatus = pgEnum("poi_status", ["visited", "wishlist"]);
export const poiVerdict = pgEnum("poi_verdict", ["would_return", "neutral", "avoid"]);
export const maintenanceScope = pgEnum("maintenance_scope", ["chassis", "living_area", "fixed_legal"]);
export const alertTriggerType = pgEnum("alert_trigger_type", ["date", "km", "hybrid"]);
export const geocodingStatus = pgEnum("geocoding_status", ["resolved", "ambiguous", "not_found"]);

export const vehicles = pgTable("vehicles", {
  id: uuid("id").defaultRandom().primaryKey(), userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  name: text("name").notNull(), brand: text("brand"), model: text("model"), year: integer("year"), licensePlate: text("license_plate"), vin: text("vin"),
  dimensionsJson: jsonb("dimensions_json"), currentOdometer: integer("current_odometer").default(0).notNull(), odometerUpdatedAt: date("odometer_updated_at"),
  status: vehicleStatus("status").default("active").notNull(), ...timestamps,
}, (table) => [
  unique("vehicles_user_id_id_uq").on(table.userId, table.id),
  index("vehicles_user_status_idx").on(table.userId, table.status),
]);

export const routes = pgTable("routes", {
  id: uuid("id").defaultRandom().primaryKey(), userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  vehicleId: uuid("vehicle_id").notNull(), name: text("name").notNull(), status: routeStatus("status").default("planned").notNull(),
  startDate: date("start_date"), endDate: date("end_date"), totalKm: numeric("total_km"), kmManualOverride: boolean("km_manual_override").default(false).notNull(),
  description: text("description"), rating: numeric("rating"), tagsJson: jsonb("tags_json"), ...timestamps,
}, (table) => [
  unique("routes_user_id_id_uq").on(table.userId, table.id),
  foreignKey({
    columns: [table.userId, table.vehicleId],
    foreignColumns: [vehicles.userId, vehicles.id],
    name: "routes_user_vehicle_fk",
  }),
  index("routes_user_vehicle_start_idx").on(table.userId, table.vehicleId, table.startDate),
]);

export const stages = pgTable("stages", {
  id: uuid("id").defaultRandom().primaryKey(), userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  routeId: uuid("route_id").notNull(), orderIndex: integer("order_index").notNull(), city: text("city").notNull(), country: text("country").notNull(),
  lat: doublePrecision("lat").notNull(), lng: doublePrecision("lng").notNull(), arrivalDate: date("arrival_date"), nights: integer("nights").default(0).notNull(), stageKm: numeric("stage_km").default("0").notNull(),
  whatToSeeJson: jsonb("what_to_see_json"), overnightNote: text("overnight_note"), observations: text("observations"), ...timestamps,
}, (table) => [
  unique("stages_user_id_id_uq").on(table.userId, table.id),
  foreignKey({
    columns: [table.userId, table.routeId],
    foreignColumns: [routes.userId, routes.id],
    name: "stages_user_route_fk",
  }),
  index("stages_route_order_idx").on(table.routeId, table.orderIndex),
]);

export const pois = pgTable("pois", {
  id: uuid("id").defaultRandom().primaryKey(), userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  routeId: uuid("route_id"), stageId: uuid("stage_id"),
  name: text("name").notNull(), status: poiStatus("status").notNull(), category: text("category").notNull(), lat: doublePrecision("lat").notNull(), lng: doublePrecision("lng").notNull(), city: text("city"), country: text("country"),
  rating: numeric("rating"), verdict: poiVerdict("verdict"), observations: text("observations"), tagsJson: jsonb("tags_json"), externalLinksJson: jsonb("external_links_json"), ...timestamps,
}, (table) => [
  foreignKey({
    columns: [table.userId, table.routeId],
    foreignColumns: [routes.userId, routes.id],
    name: "pois_user_route_fk",
  }),
  foreignKey({
    columns: [table.userId, table.stageId],
    foreignColumns: [stages.userId, stages.id],
    name: "pois_user_stage_fk",
  }),
  foreignKey({ columns: [table.stageId], foreignColumns: [stages.id], name: "pois_stage_id_fk" }).onDelete("set null"),
  index("pois_user_status_category_idx").on(table.userId, table.status, table.category),
]);

export const expenses = pgTable("expenses", {
  id: uuid("id").defaultRandom().primaryKey(), userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }), routeId: uuid("route_id").notNull(),
  stageId: uuid("stage_id"), expenseDate: date("expense_date").notNull(), concept: text("concept").notNull(), category: text("category").notNull(), amountEur: numeric("amount_eur", { precision: 10, scale: 2 }).notNull(), paymentMethod: text("payment_method"), ...timestamps,
}, (table) => [
  foreignKey({
    columns: [table.userId, table.routeId],
    foreignColumns: [routes.userId, routes.id],
    name: "expenses_user_route_fk",
  }),
  foreignKey({
    columns: [table.userId, table.stageId],
    foreignColumns: [stages.userId, stages.id],
    name: "expenses_user_stage_fk",
  }),
  foreignKey({ columns: [table.stageId], foreignColumns: [stages.id], name: "expenses_stage_id_fk" }).onDelete("set null"),
  index("expenses_user_route_date_idx").on(table.userId, table.routeId, table.expenseDate),
]);

export const maintenanceAlerts = pgTable("maintenance_alerts", {
  id: uuid("id").defaultRandom().primaryKey(), userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }), vehicleId: uuid("vehicle_id").notNull(), title: text("title").notNull(), scope: maintenanceScope("scope").notNull(), category: text("category").notNull(), triggerType: alertTriggerType("trigger_type").notNull(), targetDate: date("target_date"), targetKm: integer("target_km"), warnDays: integer("warn_days").default(30).notNull(), urgentDays: integer("urgent_days").default(7).notNull(), warnKm: integer("warn_km").default(1500).notNull(), urgentKm: integer("urgent_km").default(500).notNull(), isRecurring: boolean("is_recurring").default(false).notNull(), everyMonths: integer("every_months"), everyKm: integer("every_km"), isActive: boolean("is_active").default(true).notNull(), notes: text("notes"), ...timestamps,
}, (table) => [
  unique("maintenance_alerts_user_id_id_uq").on(table.userId, table.id),
  foreignKey({
    columns: [table.userId, table.vehicleId],
    foreignColumns: [vehicles.userId, vehicles.id],
    name: "maintenance_alerts_user_vehicle_fk",
  }),
  index("maintenance_alerts_user_vehicle_active_idx").on(table.userId, table.vehicleId, table.isActive),
]);

export const maintenanceLogs = pgTable("maintenance_logs", {
  id: uuid("id").defaultRandom().primaryKey(), userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }), vehicleId: uuid("vehicle_id").notNull(), originAlertId: uuid("origin_alert_id"),
  title: text("title").notNull(), scope: maintenanceScope("scope").notNull(), category: text("category").notNull(), performedAt: date("performed_at").notNull(), kmAtService: integer("km_at_service"), costEur: numeric("cost_eur", { precision: 10, scale: 2 }).notNull(), provider: text("provider"), notes: text("notes"), ...timestamps,
}, (table) => [
  foreignKey({
    columns: [table.userId, table.vehicleId],
    foreignColumns: [vehicles.userId, vehicles.id],
    name: "maintenance_logs_user_vehicle_fk",
  }),
  foreignKey({
    columns: [table.userId, table.originAlertId],
    foreignColumns: [maintenanceAlerts.userId, maintenanceAlerts.id],
    name: "maintenance_logs_user_alert_fk",
  }),
  foreignKey({ columns: [table.originAlertId], foreignColumns: [maintenanceAlerts.id], name: "maintenance_logs_alert_id_fk" }).onDelete("set null"),
  index("maintenance_logs_user_vehicle_date_idx").on(table.userId, table.vehicleId, table.performedAt),
]);

export const geocodingCache = pgTable("geocoding_cache", {
  id: uuid("id").defaultRandom().primaryKey(), cityNorm: text("city_norm").notNull(), countryNorm: text("country_norm").notNull(), status: geocodingStatus("status").notNull(), lat: doublePrecision("lat"), lng: doublePrecision("lng"), candidatesJson: jsonb("candidates_json"), updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [uniqueIndex("geocoding_cache_city_country_uq").on(table.cityNorm, table.countryNorm)]);

export const schema = { user, session, account, verification, vehicles, routes, stages, pois, expenses, maintenanceLogs, maintenanceAlerts, geocodingCache };
