import { and, asc, count, eq, max, ne, sql } from "drizzle-orm";
import { subjects, tasks } from "../../db/schema.js";
import { AppError } from "../../utils/errors.js";

const subjectFields = {
  id: subjects.id,
  name: subjects.name,
  description: subjects.description,
  icon: subjects.icon,
  color: subjects.color,
  isArchived: subjects.isArchived,
  sortOrder: subjects.sortOrder,
  createdAt: subjects.createdAt,
  updatedAt: subjects.updatedAt,
  archivedAt: subjects.archivedAt,
};

function notFoundError() {
  return new AppError("Subject was not found.", {
    code: "SUBJECT_NOT_FOUND",
    statusCode: 404,
  });
}

function duplicateNameError() {
  return new AppError("You already have a subject with this name.", {
    code: "SUBJECT_NAME_TAKEN",
    details: [{ field: "name", message: "Choose a different subject name." }],
    statusCode: 409,
  });
}

function hasTasksError(taskCount) {
  return new AppError("This subject still has tasks. Reassign or delete them first.", {
    code: "SUBJECT_HAS_TASKS",
    details: { taskCount },
    statusCode: 409,
  });
}

function isUniqueViolation(error) {
  return error?.code === "23505" || error?.cause?.code === "23505";
}

function isForeignKeyViolation(error) {
  return error?.code === "23503" || error?.cause?.code === "23503";
}

export function createSubjectsService({ db }) {
  async function taskCounts(userId) {
    const rows = await db
      .select({ subjectId: tasks.subjectId, taskCount: count(tasks.id) })
      .from(tasks)
      .where(eq(tasks.userId, userId))
      .groupBy(tasks.subjectId);
    return new Map(rows.filter((row) => row.subjectId).map((row) => [row.subjectId, Number(row.taskCount)]));
  }

  async function get(userId, id) {
    const [subject] = await db
      .select(subjectFields)
      .from(subjects)
      .where(and(eq(subjects.id, id), eq(subjects.userId, userId)))
      .limit(1);
    if (!subject) throw notFoundError();

    const [result] = await db
      .select({ taskCount: count(tasks.id) })
      .from(tasks)
      .where(and(eq(tasks.userId, userId), eq(tasks.subjectId, id)));
    return { ...subject, taskCount: Number(result.taskCount) };
  }

  async function ensureUniqueName(userId, name, excludedId) {
    const conditions = [
      eq(subjects.userId, userId),
      sql`lower(${subjects.name}) = lower(${name})`,
    ];
    if (excludedId) conditions.push(ne(subjects.id, excludedId));
    const [duplicate] = await db.select({ id: subjects.id }).from(subjects).where(and(...conditions)).limit(1);
    if (duplicate) throw duplicateNameError();
  }

  return {
    async list(userId, filter) {
      const conditions = [eq(subjects.userId, userId)];
      if (filter === "active") conditions.push(eq(subjects.isArchived, false));
      if (filter === "archived") conditions.push(eq(subjects.isArchived, true));

      const [rows, counts] = await Promise.all([
        db
          .select(subjectFields)
          .from(subjects)
          .where(and(...conditions))
          .orderBy(asc(subjects.sortOrder), asc(subjects.createdAt)),
        taskCounts(userId),
      ]);
      return rows.map((subject) => ({ ...subject, taskCount: counts.get(subject.id) ?? 0 }));
    },

    get,

    async create(userId, input) {
      await ensureUniqueName(userId, input.name);
      const [ordering] = await db
        .select({ value: max(subjects.sortOrder) })
        .from(subjects)
        .where(eq(subjects.userId, userId));

      try {
        const [subject] = await db
          .insert(subjects)
          .values({
            userId,
            name: input.name,
            description: input.description ?? null,
            icon: input.icon ?? "general",
            color: input.color ?? "forest",
            sortOrder: Number(ordering.value ?? -1) + 1,
          })
          .returning(subjectFields);
        return { ...subject, taskCount: 0 };
      } catch (error) {
        if (isUniqueViolation(error)) throw duplicateNameError();
        throw error;
      }
    },

    async update(userId, id, input) {
      await get(userId, id);
      if (input.name) await ensureUniqueName(userId, input.name, id);

      try {
        const [subject] = await db
          .update(subjects)
          .set({ ...input, updatedAt: new Date() })
          .where(and(eq(subjects.id, id), eq(subjects.userId, userId)))
          .returning(subjectFields);
        const current = await get(userId, id);
        return { ...subject, taskCount: current.taskCount };
      } catch (error) {
        if (isUniqueViolation(error)) throw duplicateNameError();
        throw error;
      }
    },

    async archive(userId, id) {
      await get(userId, id);
      const [subject] = await db
        .update(subjects)
        .set({ isArchived: true, archivedAt: new Date(), updatedAt: new Date() })
        .where(and(eq(subjects.id, id), eq(subjects.userId, userId)))
        .returning(subjectFields);
      const current = await get(userId, id);
      return { ...subject, taskCount: current.taskCount };
    },

    async restore(userId, id) {
      await get(userId, id);
      const [subject] = await db
        .update(subjects)
        .set({ isArchived: false, archivedAt: null, updatedAt: new Date() })
        .where(and(eq(subjects.id, id), eq(subjects.userId, userId)))
        .returning(subjectFields);
      const current = await get(userId, id);
      return { ...subject, taskCount: current.taskCount };
    },

    async delete(userId, id) {
      try {
        return await db.transaction(async (transaction) => {
          const [subject] = await transaction
            .select({ id: subjects.id })
            .from(subjects)
            .where(and(eq(subjects.id, id), eq(subjects.userId, userId)))
            .limit(1);
          if (!subject) throw notFoundError();

          const [result] = await transaction
            .select({ taskCount: count(tasks.id) })
            .from(tasks)
            .where(and(eq(tasks.userId, userId), eq(tasks.subjectId, id)));
          const taskCount = Number(result.taskCount);
          if (taskCount > 0) throw hasTasksError(taskCount);

          await transaction
            .delete(subjects)
            .where(and(eq(subjects.id, id), eq(subjects.userId, userId)));
          return { id };
        });
      } catch (error) {
        if (isForeignKeyViolation(error)) throw hasTasksError(1);
        throw error;
      }
    },
  };
}
