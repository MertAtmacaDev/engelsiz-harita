CREATE TYPE "public"."passability" AS ENUM('blocked', 'narrow');--> statement-breakpoint
CREATE TABLE "complaints" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "complaints_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"obstacle_id" uuid NOT NULL,
	"user_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "complaints_obstacle_id_user_id_unique" UNIQUE("obstacle_id","user_id")
);
--> statement-breakpoint
ALTER TABLE "obstacles" ADD COLUMN "passability" "passability";--> statement-breakpoint
ALTER TABLE "complaints" ADD CONSTRAINT "complaints_obstacle_id_obstacles_id_fk" FOREIGN KEY ("obstacle_id") REFERENCES "public"."obstacles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "complaints" ADD CONSTRAINT "complaints_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "complaints_user_id_created_at_idx" ON "complaints" USING btree ("user_id","created_at");