CREATE TYPE "public"."alert_trigger_type" AS ENUM('date', 'km', 'hybrid');--> statement-breakpoint
CREATE TYPE "public"."geocoding_status" AS ENUM('resolved', 'ambiguous', 'not_found');--> statement-breakpoint
CREATE TYPE "public"."maintenance_scope" AS ENUM('chassis', 'living_area', 'fixed_legal');--> statement-breakpoint
CREATE TYPE "public"."poi_status" AS ENUM('visited', 'wishlist');--> statement-breakpoint
CREATE TYPE "public"."poi_verdict" AS ENUM('would_return', 'neutral', 'avoid');--> statement-breakpoint
CREATE TYPE "public"."route_status" AS ENUM('planned', 'in_progress', 'completed');--> statement-breakpoint
CREATE TYPE "public"."vehicle_status" AS ENUM('active', 'archived');--> statement-breakpoint
CREATE TABLE "account" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp with time zone,
	"refresh_token_expires_at" timestamp with time zone,
	"scope" text,
	"password" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "expenses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"route_id" uuid NOT NULL,
	"stage_id" uuid,
	"expense_date" date NOT NULL,
	"concept" text NOT NULL,
	"category" text NOT NULL,
	"amount_eur" numeric(10, 2) NOT NULL,
	"payment_method" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "geocoding_cache" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"city_norm" text NOT NULL,
	"country_norm" text NOT NULL,
	"status" "geocoding_status" NOT NULL,
	"lat" double precision,
	"lng" double precision,
	"candidates_json" jsonb,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "maintenance_alerts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"vehicle_id" uuid NOT NULL,
	"title" text NOT NULL,
	"scope" "maintenance_scope" NOT NULL,
	"category" text NOT NULL,
	"trigger_type" "alert_trigger_type" NOT NULL,
	"target_date" date,
	"target_km" integer,
	"warn_days" integer DEFAULT 30 NOT NULL,
	"urgent_days" integer DEFAULT 7 NOT NULL,
	"warn_km" integer DEFAULT 1500 NOT NULL,
	"urgent_km" integer DEFAULT 500 NOT NULL,
	"is_recurring" boolean DEFAULT false NOT NULL,
	"every_months" integer,
	"every_km" integer,
	"is_active" boolean DEFAULT true NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "maintenance_alerts_user_id_id_uq" UNIQUE("user_id","id")
);
--> statement-breakpoint
CREATE TABLE "maintenance_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"vehicle_id" uuid NOT NULL,
	"origin_alert_id" uuid,
	"title" text NOT NULL,
	"scope" "maintenance_scope" NOT NULL,
	"category" text NOT NULL,
	"performed_at" date NOT NULL,
	"km_at_service" integer,
	"cost_eur" numeric(10, 2) NOT NULL,
	"provider" text,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pois" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"route_id" uuid,
	"stage_id" uuid,
	"name" text NOT NULL,
	"status" "poi_status" NOT NULL,
	"category" text NOT NULL,
	"lat" double precision NOT NULL,
	"lng" double precision NOT NULL,
	"city" text,
	"country" text,
	"rating" numeric,
	"verdict" "poi_verdict",
	"observations" text,
	"tags_json" jsonb,
	"external_links_json" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "routes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"vehicle_id" uuid NOT NULL,
	"name" text NOT NULL,
	"status" "route_status" DEFAULT 'planned' NOT NULL,
	"start_date" date,
	"end_date" date,
	"total_km" numeric,
	"km_manual_override" boolean DEFAULT false NOT NULL,
	"description" text,
	"rating" numeric,
	"tags_json" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "routes_user_id_id_uq" UNIQUE("user_id","id")
);
--> statement-breakpoint
CREATE TABLE "session" (
	"id" text PRIMARY KEY NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"token" text NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "stages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"route_id" uuid NOT NULL,
	"order_index" integer NOT NULL,
	"city" text NOT NULL,
	"country" text NOT NULL,
	"lat" double precision NOT NULL,
	"lng" double precision NOT NULL,
	"arrival_date" date,
	"nights" integer DEFAULT 0 NOT NULL,
	"stage_km" numeric DEFAULT '0' NOT NULL,
	"what_to_see_json" jsonb,
	"overnight_note" text,
	"observations" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "stages_user_id_id_uq" UNIQUE("user_id","id")
);
--> statement-breakpoint
CREATE TABLE "user" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
 CREATE TABLE "vehicles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"brand" text,
	"model" text,
	"year" integer,
	"license_plate" text,
	"vin" text,
	"dimensions_json" jsonb,
	"current_odometer" integer DEFAULT 0 NOT NULL,
	"odometer_updated_at" date,
	"status" "vehicle_status" DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "vehicles_user_id_id_uq" UNIQUE("user_id","id")
);
--> statement-breakpoint
CREATE TABLE "verification" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
 );
 --> statement-breakpoint
CREATE FUNCTION "public"."clear_poi_route_reference"() RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  UPDATE "pois"
  SET "route_id" = NULL
  WHERE "user_id" = OLD."user_id" AND "route_id" = OLD."id";
  RETURN OLD;
END;
$$;--> statement-breakpoint
CREATE TRIGGER "routes_clear_poi_route_reference"
BEFORE DELETE ON "routes"
FOR EACH ROW
EXECUTE FUNCTION "public"."clear_poi_route_reference"();--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_user_route_fk" FOREIGN KEY ("user_id","route_id") REFERENCES "public"."routes"("user_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_user_stage_fk" FOREIGN KEY ("user_id","stage_id") REFERENCES "public"."stages"("user_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_stage_id_fk" FOREIGN KEY ("stage_id") REFERENCES "public"."stages"("id") ON DELETE SET NULL ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "maintenance_alerts" ADD CONSTRAINT "maintenance_alerts_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "maintenance_alerts" ADD CONSTRAINT "maintenance_alerts_user_vehicle_fk" FOREIGN KEY ("user_id","vehicle_id") REFERENCES "public"."vehicles"("user_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "maintenance_logs" ADD CONSTRAINT "maintenance_logs_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "maintenance_logs" ADD CONSTRAINT "maintenance_logs_user_vehicle_fk" FOREIGN KEY ("user_id","vehicle_id") REFERENCES "public"."vehicles"("user_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "maintenance_logs" ADD CONSTRAINT "maintenance_logs_user_alert_fk" FOREIGN KEY ("user_id","origin_alert_id") REFERENCES "public"."maintenance_alerts"("user_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "maintenance_logs" ADD CONSTRAINT "maintenance_logs_alert_id_fk" FOREIGN KEY ("origin_alert_id") REFERENCES "public"."maintenance_alerts"("id") ON DELETE SET NULL ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pois" ADD CONSTRAINT "pois_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pois" ADD CONSTRAINT "pois_user_route_fk" FOREIGN KEY ("user_id","route_id") REFERENCES "public"."routes"("user_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pois" ADD CONSTRAINT "pois_user_stage_fk" FOREIGN KEY ("user_id","stage_id") REFERENCES "public"."stages"("user_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pois" ADD CONSTRAINT "pois_stage_id_fk" FOREIGN KEY ("stage_id") REFERENCES "public"."stages"("id") ON DELETE SET NULL ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "routes" ADD CONSTRAINT "routes_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "routes" ADD CONSTRAINT "routes_user_vehicle_fk" FOREIGN KEY ("user_id","vehicle_id") REFERENCES "public"."vehicles"("user_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stages" ADD CONSTRAINT "stages_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stages" ADD CONSTRAINT "stages_user_route_fk" FOREIGN KEY ("user_id","route_id") REFERENCES "public"."routes"("user_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "account_user_idx" ON "account" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "expenses_user_route_date_idx" ON "expenses" USING btree ("user_id","route_id","expense_date");--> statement-breakpoint
CREATE UNIQUE INDEX "geocoding_cache_city_country_uq" ON "geocoding_cache" USING btree ("city_norm","country_norm");--> statement-breakpoint
CREATE INDEX "maintenance_alerts_user_vehicle_active_idx" ON "maintenance_alerts" USING btree ("user_id","vehicle_id","is_active");--> statement-breakpoint
CREATE INDEX "maintenance_logs_user_vehicle_date_idx" ON "maintenance_logs" USING btree ("user_id","vehicle_id","performed_at");--> statement-breakpoint
CREATE INDEX "pois_user_status_category_idx" ON "pois" USING btree ("user_id","status","category");--> statement-breakpoint
CREATE INDEX "routes_user_vehicle_start_idx" ON "routes" USING btree ("user_id","vehicle_id","start_date");--> statement-breakpoint
CREATE UNIQUE INDEX "session_token_uq" ON "session" USING btree ("token");--> statement-breakpoint
CREATE INDEX "session_user_idx" ON "session" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "stages_route_order_idx" ON "stages" USING btree ("route_id","order_index");--> statement-breakpoint
CREATE UNIQUE INDEX "user_email_uq" ON "user" USING btree ("email");--> statement-breakpoint
CREATE INDEX "vehicles_user_status_idx" ON "vehicles" USING btree ("user_id","status");
