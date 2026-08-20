import { and, asc, eq, isNull, max } from "drizzle-orm";
import { subjects, tasks } from "../../db/schema.js";
import { AppError } from "../../utils/errors.js";

const taskFields = {
  id: tasks.id,
  subjectId: tasks.subjectId,
  title: tasks.title,
  description: tasks.description,
  status: tasks.status,
  priority: tasks.priority,
  dueDate: tasks.dueDate,
  sortOrder: tasks.sortOrder,
  createdAt: tasks.createdAt,
  updatedAt: tasks.updatedAt,
  completedAt: tasks.completedAt,
  archivedAt: tasks.archivedAt,
  subjectName: subjects.name,
  subjectIcon: subjects.icon,
  subjectColor: subjects.color,
  subjectIsArchived: subjects.isArchived,
};

function toPublicTask(row) {
  const {
    subjectName,
    subjectIcon,
    subjectColor,
    subjectIsArchived,
    ...task
  } = row;
  return {
    ...task,
    subject: task.subjectId
      ? {
          id: task.subjectId,
          name: subjectName,
          icon: subjectIcon,
          color: subjectColor,
          isArchived: subjectIsArchived,
        }
      : null,
  };
}

function notFoundError() {
  return new AppError("Task was not found.", { code: "TASK_NOT_FOUND", statusCode: 404 });
}

function subjectUnavailableError() {
  return new AppError("The selected subject is unavailable.", {
    code: "SUBJECT_NOT_AVAILABLE",
    details: [{ field: "subjectId", message: "Choose one of your subjects." }],
    statusCode: 400,
  });
}

function transitionError(message) {
  return new AppError(message, { code: "INVALID_TASK_TRANSITION", statusCode: 409 });
}

function orderError() {
  return new AppError("Task order is out of date. Refresh and try again.", {
    code: "INVALID_TASK_ORDER",
    statusCode: 409,
  });
}

export function createTasksService({ db }) {
  async function queryTasks(database, conditions) {
    const rows = await database
      .select(taskFields)
      .from(tasks)
      .leftJoin(subjects, eq(tasks.subjectId, subjects.id))
      .where(and(...conditions))
      .orderBy(asc(tasks.sortOrder), asc(tasks.createdAt));
    return rows.map(toPublicTask);
  }

  async function get(userId, id) {
    const [task] = await queryTasks(db, [eq(tasks.id, id), eq(tasks.userId, userId)]);
    if (!task) throw notFoundError();
    return task;
  }

  async function assertSubject(userId, subjectId) {
    if (!subjectId) return;
    const [subject] = await db
      .select({ id: subjects.id })
      .from(subjects)
      .where(and(eq(subjects.id, subjectId), eq(subjects.userId, userId)))
      .limit(1);
    if (!subject) throw subjectUnavailableError();
  }

  async function updateRecord(userId, id, changes) {
    await db
      .update(tasks)
      .set({ ...changes, updatedAt: new Date() })
      .where(and(eq(tasks.id, id), eq(tasks.userId, userId)));
    return get(userId, id);
  }

  return {
    async list(userId, filters) {
      const conditions = [eq(tasks.userId, userId)];
      if (filters.status !== "all") conditions.push(eq(tasks.status, filters.status));
      if (filters.subjectId === "none") conditions.push(isNull(tasks.subjectId));
      else if (filters.subjectId) conditions.push(eq(tasks.subjectId, filters.subjectId));
      if (filters.priority) conditions.push(eq(tasks.priority, filters.priority));
      if (filters.dueDate) conditions.push(eq(tasks.dueDate, filters.dueDate));
      return queryTasks(db, conditions);
    },

    get,

    async create(userId, input) {
      await assertSubject(userId, input.subjectId);
      const [ordering] = await db
        .select({ value: max(tasks.sortOrder) })
        .from(tasks)
        .where(eq(tasks.userId, userId));
      const [created] = await db
        .insert(tasks)
        .values({
          userId,
          title: input.title,
          description: input.description ?? null,
          subjectId: input.subjectId ?? null,
          priority: input.priority ?? "medium",
          dueDate: input.dueDate ?? null,
          sortOrder: Number(ordering.value ?? -1) + 1,
        })
        .returning({ id: tasks.id });
      return get(userId, created.id);
    },

    async update(userId, id, input) {
      await get(userId, id);
      if (input.subjectId !== undefined) await assertSubject(userId, input.subjectId);
      return updateRecord(userId, id, input);
    },

    async complete(userId, id) {
      const task = await get(userId, id);
      if (task.status !== "active") throw transitionError("Only active tasks can be completed.");
      return updateRecord(userId, id, { status: "completed", completedAt: new Date() });
    },

    async reopen(userId, id) {
      const task = await get(userId, id);
      if (task.status !== "completed") throw transitionError("Only completed tasks can be reopened.");
      return updateRecord(userId, id, { status: "active", completedAt: null });
    },

    async archive(userId, id) {
      const task = await get(userId, id);
      if (task.status === "archived") throw transitionError("This task is already archived.");
      return updateRecord(userId, id, { status: "archived", archivedAt: new Date() });
    },

    async restore(userId, id) {
      const task = await get(userId, id);
      if (task.status !== "archived") throw transitionError("Only archived tasks can be restored.");
      return updateRecord(userId, id, {
        status: "active",
        archivedAt: null,
        completedAt: null,
      });
    },

    async delete(userId, id) {
      const [deleted] = await db
        .delete(tasks)
        .where(and(eq(tasks.id, id), eq(tasks.userId, userId)))
        .returning({ id: tasks.id });
      if (!deleted) throw notFoundError();
      return deleted;
    },

    async reorder(userId, orderedIds) {
      const current = await db
        .select({ id: tasks.id })
        .from(tasks)
        .where(and(eq(tasks.userId, userId), eq(tasks.status, "active")))
        .orderBy(asc(tasks.sortOrder), asc(tasks.createdAt));
      const currentIds = current.map((task) => task.id);
      if (
        currentIds.length !== orderedIds.length ||
        currentIds.some((id) => !orderedIds.includes(id))
      ) throw orderError();

      await db.transaction(async (transaction) => {
        for (const [sortOrder, id] of orderedIds.entries()) {
          await transaction
            .update(tasks)
            .set({ sortOrder, updatedAt: new Date() })
            .where(and(eq(tasks.id, id), eq(tasks.userId, userId), eq(tasks.status, "active")));
        }
      });
      return queryTasks(db, [eq(tasks.userId, userId), eq(tasks.status, "active")]);
    },
  };
}
