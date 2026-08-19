import { settingsPatchSchema } from "../../../shared/settings.js";
import { validationError } from "../../utils/errors.js";

function parsePatch(body) {
  const result = settingsPatchSchema.safeParse(body);
  if (!result.success) throw validationError(result.error);
  return result.data;
}

export async function settingsRoutes(app, { settingsService }) {
  app.get("/", { preHandler: app.authenticate }, async (request) => ({
    data: { settings: await settingsService.get(request.user.id) },
  }));

  app.patch("/", { preHandler: app.authenticate }, async (request) => {
    const changes = parsePatch(request.body);
    const settings = await settingsService.update(request.user.id, changes);
    return { data: { settings } };
  });
}
