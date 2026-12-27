import { relations, sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { OBSTACLE_TYPE_CODES } from "../../lib/obstacle-types.ts";
import { PASSABILITY_CODES } from "../../lib/passability.ts";
import { users } from "./auth.ts";
import { districts } from "./places.ts";
import { geographyPoint } from "./postgis.ts";

export const obstacleTypeEnum = pgEnum("obstacle_type", OBSTACLE_TYPE_CODES);
export const obstacleStatusEnum = pgEnum("obstacle_status", ["active", "resolved"]);
export const passabilityEnum = pgEnum("passability", PASSABILITY_CODES);
export const reportReasonEnum = pgEnum("report_reason", [
  "personal_data",
  "inappropriate",
  "fake",
  "other",
]);

export const obstacles = pgTable(
  "obstacles",
  {
    // uuid because the id appears in public URLs
    id: uuid("id").primaryKey().defaultRandom(),
    type: obstacleTypeEnum("type").notNull(),
    note: text("note"),
    // null when the reporter did not say
    passability: passabilityEnum("passability"),
    location: geographyPoint("location").notNull(),
    // Filled in the background after the obstacle is saved
    address: text("address"),
    districtId: integer("district_id")
      .notNull()
      .references(() => districts.id, { onDelete: "restrict" }),
    // Cleared when the photo is deleted after the retention period
    photoPath: text("photo_path"),
    isTemporary: boolean("is_temporary").notNull(),
    status: obstacleStatusEnum("status").default("active").notNull(),
    isHidden: boolean("is_hidden").default(false).notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    // Set to null when the account is deleted, so the obstacle stays but is anonymous
    createdBy: text("created_by").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("obstacles_location_idx").using("gist", table.location),
    index("obstacles_district_id_idx").on(table.districtId),
    index("obstacles_created_by_created_at_idx").on(table.createdBy, table.createdAt),
    check(
      "obstacles_expires_at_matches_temporary",
      sql`${table.isTemporary} = (${table.expiresAt} IS NOT NULL)`,
    ),
    check(
      "obstacles_resolved_at_matches_status",
      sql`(${table.status} = 'resolved') = (${table.resolvedAt} IS NOT NULL)`,
    ),
  ],
);

export const confirmations = pgTable(
  "confirmations",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    obstacleId: uuid("obstacle_id")
      .notNull()
      .references(() => obstacles.id, { onDelete: "cascade" }),
    userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
    stillThere: boolean("still_there").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("confirmations_obstacle_id_created_at_idx").on(
      table.obstacleId,
      table.createdAt,
    ),
    index("confirmations_user_id_created_at_idx").on(table.userId, table.createdAt),
  ],
);

export const contentReports = pgTable(
  "content_reports",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    obstacleId: uuid("obstacle_id")
      .notNull()
      .references(() => obstacles.id, { onDelete: "cascade" }),
    userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
    reason: reportReasonEnum("reason").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    // One report per user per obstacle
    unique("content_reports_obstacle_id_user_id_unique").on(
      table.obstacleId,
      table.userId,
    ),
  ],
);

// Users who say they sent the complaint text to the municipality
export const complaints = pgTable(
  "complaints",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    obstacleId: uuid("obstacle_id")
      .notNull()
      .references(() => obstacles.id, { onDelete: "cascade" }),
    userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("complaints_obstacle_id_user_id_unique").on(table.obstacleId, table.userId),
    index("complaints_user_id_created_at_idx").on(table.userId, table.createdAt),
  ],
);

export const obstaclesRelations = relations(obstacles, ({ one, many }) => ({
  district: one(districts, {
    fields: [obstacles.districtId],
    references: [districts.id],
  }),
  creator: one(users, {
    fields: [obstacles.createdBy],
    references: [users.id],
  }),
  confirmations: many(confirmations),
  contentReports: many(contentReports),
  complaints: many(complaints),
}));

export const complaintsRelations = relations(complaints, ({ one }) => ({
  obstacle: one(obstacles, {
    fields: [complaints.obstacleId],
    references: [obstacles.id],
  }),
  user: one(users, {
    fields: [complaints.userId],
    references: [users.id],
  }),
}));

export const confirmationsRelations = relations(confirmations, ({ one }) => ({
  obstacle: one(obstacles, {
    fields: [confirmations.obstacleId],
    references: [obstacles.id],
  }),
  user: one(users, {
    fields: [confirmations.userId],
    references: [users.id],
  }),
}));

export const contentReportsRelations = relations(contentReports, ({ one }) => ({
  obstacle: one(obstacles, {
    fields: [contentReports.obstacleId],
    references: [obstacles.id],
  }),
  user: one(users, {
    fields: [contentReports.userId],
    references: [users.id],
  }),
}));
