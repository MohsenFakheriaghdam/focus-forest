import { z } from "zod";
import { timezoneSchema } from "./settings.js";

export const PASSWORD_MIN_LENGTH = 10;
export const PASSWORD_MAX_LENGTH = 128;

export function normalizeEmail(value) {
  return value.trim().toLowerCase();
}

export const emailSchema = z
  .string()
  .trim()
  .email("Enter a valid email address.")
  .max(254, "Email address is too long.")
  .transform(normalizeEmail);

export const registrationRequestSchema = z
  .object({
    email: emailSchema,
    password: z
      .string()
      .min(PASSWORD_MIN_LENGTH, `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`)
      .max(PASSWORD_MAX_LENGTH, `Password must be at most ${PASSWORD_MAX_LENGTH} characters.`),
    timezone: timezoneSchema.optional(),
  })
  .strict();

export const loginRequestSchema = z
  .object({
    email: emailSchema,
    password: z
      .string()
      .min(1, "Enter your password.")
      .max(PASSWORD_MAX_LENGTH, `Password must be at most ${PASSWORD_MAX_LENGTH} characters.`),
  })
  .strict();

export const registrationFormSchema = registrationRequestSchema
  .omit({ timezone: true })
  .extend({
    confirmPassword: z.string().min(1, "Confirm your password."),
  })
  .superRefine((values, context) => {
    if (values.password !== values.confirmPassword) {
      context.addIssue({
        code: "custom",
        message: "Passwords do not match.",
        path: ["confirmPassword"],
      });
    }
  });

export function issuesByField(error) {
  return error.issues.reduce((fields, issue) => {
    const field = issue.path[0];
    if (typeof field === "string" && !fields[field]) {
      fields[field] = issue.message;
    }
    return fields;
  }, {});
}
