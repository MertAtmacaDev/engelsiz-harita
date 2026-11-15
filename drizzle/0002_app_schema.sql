-- Edited by hand: drizzle-kit quotes the geography type because it is not in its native type list
CREATE TYPE "public"."obstacle_status" AS ENUM('active', 'resolved');--> statement-breakpoint
CREATE TYPE "public"."obstacle_type" AS ENUM('parked_vehicle', 'construction', 'no_ramp', 'broken_pavement', 'pole_sign', 'stairs', 'other');--> statement-breakpoint
CREATE TYPE "public"."report_reason" AS ENUM('personal_data', 'inappropriate', 'fake', 'other');--> statement-breakpoint
CREATE TABLE "confirmations" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "confirmations_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"obstacle_id" uuid NOT NULL,
	"user_id" text,
	"still_there" boolean NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "content_reports" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "content_reports_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"obstacle_id" uuid NOT NULL,
	"user_id" text,
	"reason" "report_reason" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "content_reports_obstacle_id_user_id_unique" UNIQUE("obstacle_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "obstacles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"type" "obstacle_type" NOT NULL,
	"note" text,
	"location" geography(Point, 4326) NOT NULL,
	"address" text,
	"district_id" integer NOT NULL,
	"photo_path" text,
	"is_temporary" boolean NOT NULL,
	"status" "obstacle_status" DEFAULT 'active' NOT NULL,
	"is_hidden" boolean DEFAULT false NOT NULL,
	"expires_at" timestamp with time zone,
	"resolved_at" timestamp with time zone,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "obstacles_expires_at_matches_temporary" CHECK ("obstacles"."is_temporary" = ("obstacles"."expires_at" IS NOT NULL)),
	CONSTRAINT "obstacles_resolved_at_matches_status" CHECK (("obstacles"."status" = 'resolved') = ("obstacles"."resolved_at" IS NOT NULL))
);
--> statement-breakpoint
CREATE TABLE "districts" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "districts_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"province" text NOT NULL,
	"name" text NOT NULL,
	"boundary" geometry(MultiPolygon, 4326) NOT NULL,
	"municipality_id" integer NOT NULL,
	CONSTRAINT "districts_province_name_unique" UNIQUE("province","name")
);
--> statement-breakpoint
CREATE TABLE "geocode_cache" (
	"lat" numeric(6, 4) NOT NULL,
	"lng" numeric(7, 4) NOT NULL,
	"address" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "geocode_cache_lat_lng_pk" PRIMARY KEY("lat","lng")
);
--> statement-breakpoint
CREATE TABLE "municipalities" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "municipalities_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"province" text NOT NULL,
	"name" text NOT NULL,
	"email" text,
	"web_form_url" text,
	CONSTRAINT "municipalities_province_name_unique" UNIQUE("province","name")
);
--> statement-breakpoint
ALTER TABLE "confirmations" ADD CONSTRAINT "confirmations_obstacle_id_obstacles_id_fk" FOREIGN KEY ("obstacle_id") REFERENCES "public"."obstacles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "confirmations" ADD CONSTRAINT "confirmations_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_reports" ADD CONSTRAINT "content_reports_obstacle_id_obstacles_id_fk" FOREIGN KEY ("obstacle_id") REFERENCES "public"."obstacles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_reports" ADD CONSTRAINT "content_reports_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "obstacles" ADD CONSTRAINT "obstacles_district_id_districts_id_fk" FOREIGN KEY ("district_id") REFERENCES "public"."districts"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "obstacles" ADD CONSTRAINT "obstacles_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "districts" ADD CONSTRAINT "districts_municipality_id_municipalities_id_fk" FOREIGN KEY ("municipality_id") REFERENCES "public"."municipalities"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "confirmations_obstacle_id_created_at_idx" ON "confirmations" USING btree ("obstacle_id","created_at");--> statement-breakpoint
CREATE INDEX "confirmations_user_id_created_at_idx" ON "confirmations" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "obstacles_location_idx" ON "obstacles" USING gist ("location");--> statement-breakpoint
CREATE INDEX "obstacles_district_id_idx" ON "obstacles" USING btree ("district_id");--> statement-breakpoint
CREATE INDEX "obstacles_created_by_created_at_idx" ON "obstacles" USING btree ("created_by","created_at");--> statement-breakpoint
CREATE INDEX "districts_boundary_idx" ON "districts" USING gist ("boundary");--> statement-breakpoint
CREATE INDEX "districts_municipality_id_idx" ON "districts" USING btree ("municipality_id");