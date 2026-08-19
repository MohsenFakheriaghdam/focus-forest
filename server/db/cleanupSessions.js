import { lte } from "drizzle-orm";
import { loadServerConfig } from "../config/env.js";
import { createDatabase } from "./client.js";
import { sessions } from "./schema.js";

const config = loadServerConfig();
const database = createDatabase(config.databaseUrl);

try {
  const removed = await database.db
    .delete(sessions)
    .where(lte(sessions.expiresAt, new Date()))
    .returning({ id: sessions.id });
  console.log(`Removed ${removed.length} expired session(s).`);
} finally {
  await database.close();
}
