import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema/index.ts";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL is not set");
}

// Reuse one connection pool across hot reloads in development
const globalForDb = globalThis as unknown as { dbClient?: postgres.Sql };
const client = globalForDb.dbClient ?? postgres(databaseUrl);
if (process.env.NODE_ENV !== "production") {
  globalForDb.dbClient = client;
}

export const db = drizzle({ client, schema });
