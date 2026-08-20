import { z } from "zod";

export const SUBJECT_ICONS = ["general", "book", "code", "language", "science", "design"];
export const SUBJECT_COLORS = ["forest", "blue", "violet", "amber", "rose", "slate"];
export const SUBJECT_FILTERS = ["active", "archived", "all"];

export const subjectNameSchema = z
  .string()
  .trim()
  .min(1, "Enter a subject name.")
  .max(80, "Subject name must be at most 80 characters.");

const subjectDescriptionSchema = z
  .union([
    z.string().trim().max(500, "Description must be at most 500 characters."),
    z.null(),
  ])
  .transform((value) => value || null);

const subjectFields = {
  name: subjectNameSchema,
  description: subjectDescriptionSchema.optional(),
  icon: z.enum(SUBJECT_ICONS, { error: "Choose a supported subject icon." }).optional(),
  color: z.enum(SUBJECT_COLORS, { error: "Choose a supported subject color." }).optional(),
};

export const createSubjectSchema = z.object(subjectFields).strict();
export const updateSubjectSchema = z
  .object(subjectFields)
  .partial()
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "Provide at least one subject field to update.",
  });

export const subjectListQuerySchema = z
  .object({ filter: z.enum(SUBJECT_FILTERS).default("active") })
  .strict();

export const subjectIdParamsSchema = z
  .object({ id: z.string().uuid("Subject ID must be a valid UUID.") })
  .strict();
