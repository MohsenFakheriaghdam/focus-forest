import { expect, test } from "@playwright/test";

const email = `phase-three-${Date.now()}@example.com`;
const password = "quiet-forest-2026";

test("persists, resets, and protects authenticated user settings", async ({ page }) => {
  await page.goto("/register");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Confirm password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);

  await page.getByRole("button", { name: "Log out" }).click();
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await page.goto("/settings");
  await expect(page.getByRole("heading", { name: "Settings", exact: true })).toBeVisible();

  await page.getByLabel("Theme").selectOption("dark");
  await page.getByLabel("Timezone").selectOption("Asia/Tehran");
  await page.getByLabel("Time format").selectOption("12h");
  await page.getByLabel("Date format").selectOption("DD/MM/YYYY");
  await page.getByLabel("Daily study goal (minutes)").fill("240");
  await page.getByLabel("Weekly study goal (minutes)").fill("1200");
  await page.getByLabel("Focus duration (minutes)").fill("50");
  await page.getByLabel("Short break (minutes)").fill("10");
  await page.getByLabel("Long break (minutes)").fill("30");
  await page.getByLabel("Long break interval").fill("3");
  await page.getByLabel("Auto-start breaks").check();
  await page.getByLabel("Auto-start focus").check();
  await expect(page.getByText("Unsaved changes")).toBeVisible();
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();

  await page.reload();
  await expect(page.getByLabel("Theme")).toHaveValue("dark");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.getByLabel("Timezone")).toHaveValue("Asia/Tehran");
  await expect(page.getByLabel("Daily study goal (minutes)")).toHaveValue("240");
  await expect(page.getByLabel("Weekly study goal (minutes)")).toHaveValue("1200");
  await expect(page.getByLabel("Focus duration (minutes)")).toHaveValue("50");
  await expect(page.getByLabel("Short break (minutes)")).toHaveValue("10");
  await expect(page.getByLabel("Long break (minutes)")).toHaveValue("30");
  await expect(page.getByLabel("Long break interval")).toHaveValue("3");
  await expect(page.getByLabel("Auto-start breaks")).toBeChecked();
  await expect(page.getByLabel("Auto-start focus")).toBeChecked();

  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Reset to defaults" }).click();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Theme")).toHaveValue("system");
  await expect(page.getByLabel("Timezone")).toHaveValue("UTC");
  await expect(page.getByLabel("Daily study goal (minutes)")).toHaveValue("180");
  await expect(page.getByLabel("Focus duration (minutes)")).toHaveValue("25");

  await page.reload();
  await expect(page.getByLabel("Theme")).toHaveValue("system");
  await expect(page.getByLabel("Daily study goal (minutes)")).toHaveValue("180");
  await page.getByRole("button", { name: "Log out" }).click();
  await page.goto("/settings");
  await expect(page).toHaveURL(/\/login$/);
});
