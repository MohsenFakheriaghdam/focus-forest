import { z } from "zod";

const publicEnvironmentSchema = z.object({
  VITE_API_BASE_URL: z.string().trim().min(1).default("/api"),
});

const parsedEnvironment = publicEnvironmentSchema.safeParse(import.meta.env);

if (!parsedEnvironment.success) {
  throw new Error("Invalid public application environment configuration.");
}

export const env = Object.freeze({
  apiBaseUrl: parsedEnvironment.data.VITE_API_BASE_URL.replace(/\/$/, ""),
});
