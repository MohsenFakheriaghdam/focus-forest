import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import * as schema from "../db/schema.js";

export function createTestConfig(overrides = {}) {
  return {
    authRateLimitMax: 100,
    databaseUrl: "postgresql://unused-in-tests",
    frontendOrigin: "http://127.0.0.1:5173",
    host: "127.0.0.1",
    isProduction: false,
    nodeEnv: "test",
    port: 3001,
    sessionCookieName: "focus_forest_session",
    sessionTtlMs: 60 * 60 * 1_000,
    ...overrides,
  };
}

export async function createTestDatabase() {
  const client = new PGlite();
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: "./server/db/migrations" });

  return {
    db,
    close: () => client.close(),
  };
}

export function cookieFrom(response) {
  const header = response.headers["set-cookie"];
  const cookie = Array.isArray(header) ? header[0] : header;
  return cookie?.split(";")[0];
}
