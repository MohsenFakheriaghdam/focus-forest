import { loginRequestSchema, registrationRequestSchema } from "../../shared/auth.js";
import { validationError } from "../utils/errors.js";

function cookieOptions(config, expiresAt) {
  return {
    expires: expiresAt,
    httpOnly: true,
    path: "/",
    sameSite: "lax",
    secure: config.isProduction,
  };
}

function parseBody(schema, body) {
  const result = schema.safeParse(body);
  if (!result.success) throw validationError(result.error);
  return result.data;
}

export async function authRoutes(app, { authService, config }) {
  const rateLimit = {
    max: config.authRateLimitMax,
    timeWindow: "1 minute",
  };

  app.post(
    "/register",
    { config: { rateLimit } },
    async (request, reply) => {
      const credentials = parseBody(registrationRequestSchema, request.body);
      const result = await authService.register(credentials);

      reply
        .setCookie(
          config.sessionCookieName,
          result.session.token,
          cookieOptions(config, result.session.expiresAt),
        )
        .code(201);

      return { data: { user: result.user } };
    },
  );

  app.post(
    "/login",
    { config: { rateLimit } },
    async (request, reply) => {
      const credentials = parseBody(loginRequestSchema, request.body);
      const result = await authService.login(credentials);

      reply.setCookie(
        config.sessionCookieName,
        result.session.token,
        cookieOptions(config, result.session.expiresAt),
      );

      return { data: { user: result.user } };
    },
  );

  app.post("/logout", async (request, reply) => {
    await authService.logout(request.cookies[config.sessionCookieName]);
    reply.clearCookie(config.sessionCookieName, {
      httpOnly: true,
      path: "/",
      sameSite: "lax",
      secure: config.isProduction,
    });

    return { data: { success: true } };
  });

  app.get("/me", { preHandler: app.authenticate }, async (request) => ({
    data: { user: request.user },
  }));
}
