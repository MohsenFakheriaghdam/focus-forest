import { z } from "zod";

export const TASK_STATUSES = ["active", "completed", "archived"];
export const TASK_STATUS_FILTERS = [...TASK_STATUSES, "all"];
export const TASK_PRIORITIES = ["low", "medium", "high"];

export const taskTitleSchema = z
  .string()
  .trim()
  .min(1, "Enter a task title.")
  .max(160, "Task title must be at most 160 characters.");

const taskDescriptionSchema = z
  .union([
    z.string().trim().max(2000, "Description must be at most 2000 characters."),
    z.null(),
  ])
  .transform((value) => value || null);

function isCalendarDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const [, year, month, day] = match.map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

export const dueDateSchema = z
  .string()
  .refine(isCalendarDate, "Due date must be a valid date in YYYY-MM-DD format.");

const subjectIdSchema = z.string().uuid("Choose a valid subject.");
const taskFields = {
  title: taskTitleSchema,
  description: taskDescriptionSchema.optional(),
  subjectId: z.union([subjectIdSchema, z.null()]).optional(),
  priority: z.enum(TASK_PRIORITIES, { error: "Choose low, medium, or high priority." }).optional(),
  dueDate: z.union([dueDateSchema, z.null()]).optional(),
};

export const createTaskSchema = z.object(taskFields).strict();
export const updateTaskSchema = z
  .object(taskFields)
  .partial()
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "Provide at least one task field to update.",
  });

export const taskListQuerySchema = z
  .object({
    status: z.enum(TASK_STATUS_FILTERS).default("active"),
    subjectId: z.union([subjectIdSchema, z.literal("none")]).optional(),
    priority: z.enum(TASK_PRIORITIES).optional(),
    dueDate: dueDateSchema.optional(),
  })
  .strict();

export const taskIdParamsSchema = z
  .object({ id: z.string().uuid("Task ID must be a valid UUID.") })
  .strict();

export const reorderTasksSchema = z
  .object({
    orderedIds: z
      .array(z.string().uuid("Every task ID must be a valid UUID."))
      .min(1, "Provide at least one task to reorder.")
      .refine((ids) => new Set(ids).size === ids.length, "Task IDs must be unique."),
  })
  .strict();
