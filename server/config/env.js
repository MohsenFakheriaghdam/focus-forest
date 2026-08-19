import { z } from "zod";

const serverEnvironmentSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  HOST: z.string().min(1).default("127.0.0.1"),
  PORT: z.coerce.number().int().min(1).max(65_535).default(3001),
  DATABASE_URL: z.string().url("DATABASE_URL must be a valid PostgreSQL URL."),
  FRONTEND_ORIGIN: z.string().url("FRONTEND_ORIGIN must be a valid origin."),
  SESSION_COOKIE_NAME: z.string().regex(/^[a-zA-Z0-9_-]+$/).default("focus_forest_session"),
  SESSION_TTL_HOURS: z.coerce.number().int().min(1).max(24 * 30).default(168),
  AUTH_RATE_LIMIT_MAX: z.coerce.number().int().min(1).max(1_000).default(10),
});

export function loadServerConfig(source = process.env) {
  const parsed = serverEnvironmentSchema.safeParse(source);

  if (!parsed.success) {
    const fields = parsed.error.issues.map((issue) => issue.path.join(".")).filter(Boolean);
    throw new Error(`Invalid server environment configuration: ${fields.join(", ")}`);
  }

  const environment = parsed.data;
  return Object.freeze({
    authRateLimitMax: environment.AUTH_RATE_LIMIT_MAX,
    databaseUrl: environment.DATABASE_URL,
    frontendOrigin: environment.FRONTEND_ORIGIN,
    host: environment.HOST,
    isProduction: environment.NODE_ENV === "production",
    nodeEnv: environment.NODE_ENV,
    port: environment.PORT,
    sessionCookieName: environment.SESSION_COOKIE_NAME,
    sessionTtlMs: environment.SESSION_TTL_HOURS * 60 * 60 * 1_000,
  });
}
