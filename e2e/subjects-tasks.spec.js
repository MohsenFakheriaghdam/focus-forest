import { expect, test } from "@playwright/test";

const emailA = `phase-four-a-${Date.now()}@example.com`;
const emailB = `phase-four-b-${Date.now()}@example.com`;
const password = "quiet-forest-2026";

async function register(page, email) {
  await page.goto("/register");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Confirm password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

async function createSubject(page, name, icon) {
  await page.getByRole("button", { name: "Create subject", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Create subject" });
  await dialog.getByLabel("Name").fill(name);
  await dialog.getByLabel("Icon").selectOption(icon);
  await dialog.getByRole("button", { name: "Create subject" }).click();
  await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
}

async function createTask(page, title, subject, dueDate) {
  await page.getByRole("button", { name: "Create task", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Create task" });
  await dialog.getByLabel("Title").fill(title);
  await dialog.getByLabel("Subject (optional)").selectOption({ label: subject });
  if (dueDate) await dialog.getByLabel("Due date (optional)").fill(dueDate);
  await dialog.getByRole("button", { name: "Create task" }).click();
  await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
  if (dueDate) await expect(page.getByText(`Due ${dueDate}`)).toBeVisible();
}

test("manages subjects and tasks while preserving user isolation", async ({ page }) => {
  await register(page, emailA);
  await page.goto("/subjects");
  await createSubject(page, "Programming", "code");
  await createSubject(page, "English", "language");

  await page.goto("/tasks");
  await createTask(page, "Learn React", "Programming", "2026-09-01");
  await createTask(page, "Vocabulary", "English");

  await page.getByRole("checkbox", { name: "Complete Vocabulary" }).click();
  await page.getByRole("button", { name: "Completed" }).click();
  await expect(page.getByRole("checkbox", { name: "Reopen Vocabulary" })).toBeChecked();
  await page.getByRole("checkbox", { name: "Reopen Vocabulary" }).click();
  await page.getByRole("button", { name: "Active" }).click();
  await expect(page.getByRole("checkbox", { name: "Complete Vocabulary" })).toBeVisible();

  const learnReactCard = page.locator("section").filter({
    has: page.getByRole("heading", { name: "Learn React", exact: true }),
  });
  await learnReactCard.getByRole("button", { name: "Archive" }).click();
  await page.getByRole("button", { name: "Archived" }).click();
  await expect(page.getByRole("heading", { name: "Learn React", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Restore" }).click();
  await page.getByRole("button", { name: "Active" }).click();
  await expect(page.getByRole("heading", { name: "Learn React", exact: true })).toBeVisible();

  await page.goto("/subjects");
  const programmingCard = page.locator("section").filter({
    has: page.getByRole("heading", { name: "Programming", exact: true }),
  });
  await programmingCard.getByRole("button", { name: "Archive" }).click();
  await page.getByRole("button", { name: "Archived" }).click();
  await expect(page.getByRole("heading", { name: "Programming", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Restore" }).click();
  await page.getByRole("button", { name: "Active" }).click();
  await expect(page.getByRole("heading", { name: "Programming", exact: true })).toBeVisible();

  await page.reload();
  await expect(page.getByRole("heading", { name: "Programming", exact: true })).toBeVisible();
  const userAIds = await page.evaluate(async () => {
    const subjects = await (await fetch("/api/subjects?filter=all")).json();
    const tasks = await (await fetch("/api/tasks?status=all")).json();
    return {
      subjectId: subjects.data.subjects[0].id,
      taskId: tasks.data.tasks[0].id,
    };
  });

  await page.getByRole("button", { name: "Log out" }).click();
  await register(page, emailB);
  const isolation = await page.evaluate(async ({ subjectId, taskId }) => {
    const [subject, task, subjects, tasks] = await Promise.all([
      fetch(`/api/subjects/${subjectId}`),
      fetch(`/api/tasks/${taskId}`),
      fetch("/api/subjects"),
      fetch("/api/tasks"),
    ]);
    return {
      subjectStatus: subject.status,
      taskStatus: task.status,
      subjectCount: (await subjects.json()).data.subjects.length,
      taskCount: (await tasks.json()).data.tasks.length,
    };
  }, userAIds);

  expect(isolation).toEqual({ subjectStatus: 404, taskStatus: 404, subjectCount: 0, taskCount: 0 });
});
