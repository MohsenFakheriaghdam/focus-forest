import { buildApp } from "../app/createApp.js";
import { createTestConfig, createTestDatabase } from "./helpers.js";

const database = await createTestDatabase();
const config = createTestConfig();
const app = await buildApp({ config, database });

async function closeServer() {
  await app.close();
  await database.close();
  process.exit(0);
}

process.once("SIGINT", closeServer);
process.once("SIGTERM", closeServer);

await app.listen({ host: config.host, port: config.port });
