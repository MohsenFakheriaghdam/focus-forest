import { buildApp } from "./app/createApp.js";
import { loadServerConfig } from "./config/env.js";

const config = loadServerConfig();
const app = await buildApp({ config });

async function closeServer(signal) {
  app.log.info({ signal }, "Stopping Focus Forest API");
  await app.close();
  process.exit(0);
}

process.once("SIGINT", () => closeServer("SIGINT"));
process.once("SIGTERM", () => closeServer("SIGTERM"));

try {
  await app.listen({ host: config.host, port: config.port });
} catch (error) {
  app.log.error(error);
  process.exit(1);
}
