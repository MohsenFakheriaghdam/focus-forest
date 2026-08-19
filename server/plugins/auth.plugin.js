import fastifyPlugin from "fastify-plugin";
import { AppError } from "../utils/errors.js";

async function authenticationPlugin(app, { authService, config }) {
  app.decorateRequest("user", null);
  app.decorate("authenticate", async (request) => {
    const token = request.cookies[config.sessionCookieName];
    const user = await authService.resolveSession(token);

    if (!user) {
      throw new AppError("Authentication is required.", {
        code: "UNAUTHENTICATED",
        statusCode: 401,
      });
    }

    request.user = user;
  });
}

export const authPlugin = fastifyPlugin(authenticationPlugin, {
  name: "focus-forest-authentication",
});
