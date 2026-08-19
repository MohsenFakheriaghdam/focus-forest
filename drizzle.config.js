import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "postgresql",
  out: "./server/db/migrations",
  schema: "./server/db/schema.js",
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "postgresql://focus_forest:focus_forest@127.0.0.1:5432/focus_forest",
  },
  strict: true,
  verbose: true,
});
