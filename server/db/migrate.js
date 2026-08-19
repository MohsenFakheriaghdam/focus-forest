import { migrate } from "drizzle-orm/postgres-js/migrator";
import { loadServerConfig } from "../config/env.js";
import { createDatabase } from "./client.js";

const config = loadServerConfig();
const database = createDatabase(config.databaseUrl);

try {
  await migrate(database.db, { migrationsFolder: "./server/db/migrations" });
  console.log("Database migrations completed.");
} finally {
  await database.close();
}
