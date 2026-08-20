import {
  createSubjectSchema,
  subjectIdParamsSchema,
  subjectListQuerySchema,
  updateSubjectSchema,
} from "../../../shared/subjects.js";
import { validationError } from "../../utils/errors.js";

function parse(schema, value) {
  const result = schema.safeParse(value);
  if (!result.success) throw validationError(result.error);
  return result.data;
}

export async function subjectsRoutes(app, { subjectsService }) {
  app.addHook("preHandler", app.authenticate);

  app.get("/", async (request) => {
    const query = parse(subjectListQuerySchema, request.query ?? {});
    return { data: { subjects: await subjectsService.list(request.user.id, query.filter) } };
  });

  app.post("/", async (request, reply) => {
    const input = parse(createSubjectSchema, request.body);
    reply.code(201);
    return { data: { subject: await subjectsService.create(request.user.id, input) } };
  });

  app.get("/:id", async (request) => {
    const { id } = parse(subjectIdParamsSchema, request.params);
    return { data: { subject: await subjectsService.get(request.user.id, id) } };
  });

  app.patch("/:id", async (request) => {
    const { id } = parse(subjectIdParamsSchema, request.params);
    const input = parse(updateSubjectSchema, request.body);
    return { data: { subject: await subjectsService.update(request.user.id, id, input) } };
  });

  app.post("/:id/archive", async (request) => {
    const { id } = parse(subjectIdParamsSchema, request.params);
    return { data: { subject: await subjectsService.archive(request.user.id, id) } };
  });

  app.post("/:id/restore", async (request) => {
    const { id } = parse(subjectIdParamsSchema, request.params);
    return { data: { subject: await subjectsService.restore(request.user.id, id) } };
  });

  app.delete("/:id", async (request) => {
    const { id } = parse(subjectIdParamsSchema, request.params);
    return { data: { deleted: true, ...(await subjectsService.delete(request.user.id, id)) } };
  });
}
