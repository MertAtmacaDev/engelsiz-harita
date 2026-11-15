import { relations } from "drizzle-orm";
import {
  index,
  integer,
  numeric,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";
import { obstacles } from "./obstacles.ts";
import { geometryMultiPolygon } from "./postgis.ts";

// District names repeat across provinces (e.g. Bozkurt in Denizli and Kastamonu), so province is part of the key
export const municipalities = pgTable(
  "municipalities",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    province: text("province").notNull(),
    name: text("name").notNull(),
    email: text("email"),
    webFormUrl: text("web_form_url"),
  },
  (table) => [
    unique("municipalities_province_name_unique").on(table.province, table.name),
  ],
);

export const districts = pgTable(
  "districts",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    province: text("province").notNull(),
    name: text("name").notNull(),
    boundary: geometryMultiPolygon("boundary").notNull(),
    municipalityId: integer("municipality_id")
      .notNull()
      .references(() => municipalities.id, { onDelete: "restrict" }),
  },
  (table) => [
    unique("districts_province_name_unique").on(table.province, table.name),
    index("districts_boundary_idx").using("gist", table.boundary),
    index("districts_municipality_id_idx").on(table.municipalityId),
  ],
);

// Reverse geocoding results keyed by coordinates rounded to 4 decimals (about 11 m)
export const geocodeCache = pgTable(
  "geocode_cache",
  {
    lat: numeric("lat", { precision: 6, scale: 4, mode: "number" }).notNull(),
    lng: numeric("lng", { precision: 7, scale: 4, mode: "number" }).notNull(),
    // null when Nominatim found nothing, so the same spot is not requested again
    address: text("address"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [primaryKey({ columns: [table.lat, table.lng] })],
);

export const municipalitiesRelations = relations(municipalities, ({ many }) => ({
  districts: many(districts),
}));

export const districtsRelations = relations(districts, ({ one, many }) => ({
  municipality: one(municipalities, {
    fields: [districts.municipalityId],
    references: [municipalities.id],
  }),
  obstacles: many(obstacles),
}));
