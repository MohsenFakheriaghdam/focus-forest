import cookie from "@fastify/cookie";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import Fastify from "fastify";
import { createDatabase } from "../db/client.js";
import { settingsRoutes } from "../features/settings/settings.routes.js";
import { createSettingsService } from "../features/settings/settings.service.js";
import { subjectsRoutes } from "../features/subjects/subjects.routes.js";
import { createSubjectsService } from "../features/subjects/subjects.service.js";
import { tasksRoutes } from "../features/tasks/tasks.routes.js";
import { createTasksService } from "../features/tasks/tasks.service.js";
import { authPlugin } from "../plugins/auth.plugin.js";
import { authRoutes } from "../routes/auth.routes.js";
import { createAuthService } from "../services/auth.service.js";
import { AppError } from "../utils/errors.js";

export async function buildApp({ config, database } = {}) {
  if (!config) throw new Error("Server config is required.");

  const ownsDatabase = !database;
  const databaseConnection = database ?? createDatabase(config.databaseUrl);
  const app = Fastify({
    logger: config.nodeEnv !== "test",
    trustProxy: config.isProduction,
  });
  const settingsService = createSettingsService({ db: databaseConnection.db });
  const subjectsService = createSubjectsService({ db: databaseConnection.db });
  const tasksService = createTasksService({ db: databaseConnection.db });
  const authService = createAuthService({
    db: databaseConnection.db,
    initializeSettings: settingsService.createDefaults,
    sessionTtlMs: config.sessionTtlMs,
  });

  app.setErrorHandler((error, _request, reply) => {
    if (error instanceof AppError) {
      return reply.code(error.statusCode).send({
        error: {
          code: error.code,
          message: error.message,
          ...(error.details ? { details: error.details } : {}),
        },
      });
    }

    if (error.statusCode === 429) {
      return reply.code(429).send({
        error: {
          code: "RATE_LIMITED",
          message: "Too many authentication attempts. Please wait and try again.",
        },
      });
    }

    app.log.error({ err: error }, "Unhandled request error");
    return reply.code(500).send({
      error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred." },
    });
  });

  await app.register(cors, {
    credentials: true,
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    origin: config.frontendOrigin,
  });
  await app.register(cookie);
  await app.register(helmet, {
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
    referrerPolicy: { policy: "strict-origin-when-cross-origin" },
  });
  await app.register(rateLimit, { global: false });
  await app.register(authPlugin, { authService, config });
  await app.register(authRoutes, {
    authService,
    config,
    prefix: "/api/auth",
  });
  await app.register(settingsRoutes, {
    prefix: "/api/settings",
    settingsService,
  });
  await app.register(subjectsRoutes, {
    prefix: "/api/subjects",
    subjectsService,
  });
  await app.register(tasksRoutes, {
    prefix: "/api/tasks",
    tasksService,
  });

  app.get("/api/health", async () => ({ data: { status: "ok" } }));

  app.setNotFoundHandler((_request, reply) => {
    reply.code(404).send({
      error: { code: "NOT_FOUND", message: "The requested endpoint does not exist." },
    });
  });

  if (ownsDatabase) {
    app.addHook("onClose", () => databaseConnection.close());
  }

  return app;
}
