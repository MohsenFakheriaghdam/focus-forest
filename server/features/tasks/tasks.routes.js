import {
  createTaskSchema,
  reorderTasksSchema,
  taskIdParamsSchema,
  taskListQuerySchema,
  updateTaskSchema,
} from "../../../shared/tasks.js";
import { validationError } from "../../utils/errors.js";

function parse(schema, value) {
  const result = schema.safeParse(value);
  if (!result.success) throw validationError(result.error);
  return result.data;
}

export async function tasksRoutes(app, { tasksService }) {
  app.addHook("preHandler", app.authenticate);

  app.get("/", async (request) => {
    const query = parse(taskListQuerySchema, request.query ?? {});
    return { data: { tasks: await tasksService.list(request.user.id, query) } };
  });

  app.post("/", async (request, reply) => {
    const input = parse(createTaskSchema, request.body);
    reply.code(201);
    return { data: { task: await tasksService.create(request.user.id, input) } };
  });

  app.post("/reorder", async (request) => {
    const { orderedIds } = parse(reorderTasksSchema, request.body);
    return { data: { tasks: await tasksService.reorder(request.user.id, orderedIds) } };
  });

  app.get("/:id", async (request) => {
    const { id } = parse(taskIdParamsSchema, request.params);
    return { data: { task: await tasksService.get(request.user.id, id) } };
  });

  app.patch("/:id", async (request) => {
    const { id } = parse(taskIdParamsSchema, request.params);
    const input = parse(updateTaskSchema, request.body);
    return { data: { task: await tasksService.update(request.user.id, id, input) } };
  });

  for (const action of ["complete", "reopen", "archive", "restore"]) {
    app.post(`/:id/${action}`, async (request) => {
      const { id } = parse(taskIdParamsSchema, request.params);
      return { data: { task: await tasksService[action](request.user.id, id) } };
    });
  }

  app.delete("/:id", async (request) => {
    const { id } = parse(taskIdParamsSchema, request.params);
    return { data: { deleted: true, ...(await tasksService.delete(request.user.id, id)) } };
  });
}
