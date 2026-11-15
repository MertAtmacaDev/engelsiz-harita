import { defineConfig } from "drizzle-kit";

// drizzle-kit does not read .env by itself
process.loadEnvFile();

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema",
  out: "./drizzle",
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
  // Ignore PostGIS internal tables (spatial_ref_sys etc.)
  extensionsFilters: ["postgis"],
  strict: true,
});
