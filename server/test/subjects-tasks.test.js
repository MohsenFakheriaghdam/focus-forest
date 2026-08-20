// @vitest-environment node

import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { buildApp } from "../app/createApp.js";
import { cookieFrom, createTestConfig, createTestDatabase } from "./helpers.js";

const password = "quiet-forest-2026";

describe("subjects and tasks API", () => {
  let app;
  let database;

  beforeEach(async () => {
    database = await createTestDatabase();
    app = await buildApp({ config: createTestConfig(), database });
  });

  afterEach(async () => {
    await app.close();
    await database.close();
  });

  async function register(email = "student@example.com") {
    const response = await app.inject({
      method: "POST",
      url: "/api/auth/register",
      payload: { email, password },
    });
    return { cookie: cookieFrom(response), user: response.json().data.user };
  }

  function request(cookie, method, url, payload) {
    return app.inject({ method, url, headers: cookie ? { cookie } : {}, ...(payload ? { payload } : {}) });
  }

  async function createSubject(cookie, name, overrides = {}) {
    return request(cookie, "POST", "/api/subjects", { name, ...overrides });
  }

  async function createTask(cookie, title, overrides = {}) {
    return request(cookie, "POST", "/api/tasks", { title, ...overrides });
  }

  it("creates, lists, gets, and updates a subject with a task count", async () => {
    const { cookie } = await register();
    const created = await createSubject(cookie, "  Programming  ", {
      description: "Web development",
      icon: "code",
      color: "blue",
    });
    const id = created.json().data.subject.id;
    await createTask(cookie, "Learn React", { subjectId: id });
    const list = await request(cookie, "GET", "/api/subjects");
    const detail = await request(cookie, "GET", `/api/subjects/${id}`);
    const updated = await request(cookie, "PATCH", `/api/subjects/${id}`, {
      name: "Software Engineering",
      description: null,
      color: "violet",
    });

    expect(created.statusCode).toBe(201);
    expect(created.json().data.subject).toMatchObject({ name: "Programming", taskCount: 0 });
    expect(list.json().data.subjects[0]).toMatchObject({ id, taskCount: 1 });
    expect(detail.json().data.subject).not.toHaveProperty("userId");
    expect(updated.json().data.subject).toMatchObject({
      name: "Software Engineering",
      description: null,
      color: "violet",
      taskCount: 1,
    });
  });

  it("enforces case-insensitive subject name uniqueness per user only", async () => {
    const userA = await register("a@example.com");
    const userB = await register("b@example.com");
    await createSubject(userA.cookie, "Programming");
    const duplicate = await createSubject(userA.cookie, " programming ");
    const otherUser = await createSubject(userB.cookie, "PROGRAMMING");

    expect(duplicate.statusCode).toBe(409);
    expect(duplicate.json().error.code).toBe("SUBJECT_NAME_TAKEN");
    expect(otherUser.statusCode).toBe(201);
  });

  it("archives, filters, and restores subjects without deleting them", async () => {
    const { cookie } = await register();
    const subject = await createSubject(cookie, "English");
    const id = subject.json().data.subject.id;
    const archived = await request(cookie, "POST", `/api/subjects/${id}/archive`);
    const activeList = await request(cookie, "GET", "/api/subjects");
    const archivedList = await request(cookie, "GET", "/api/subjects?filter=archived");
    const restored = await request(cookie, "POST", `/api/subjects/${id}/restore`);

    expect(archived.json().data.subject.isArchived).toBe(true);
    expect(archived.json().data.subject.archivedAt).toBeTruthy();
    expect(activeList.json().data.subjects).toHaveLength(0);
    expect(archivedList.json().data.subjects).toHaveLength(1);
    expect(restored.json().data.subject).toMatchObject({ isArchived: false, archivedAt: null });
  });

  it("prevents subject deletion while any dependent task exists", async () => {
    const { cookie } = await register();
    const subject = await createSubject(cookie, "Science");
    const subjectId = subject.json().data.subject.id;
    const task = await createTask(cookie, "Read chapter", { subjectId });
    const blocked = await request(cookie, "DELETE", `/api/subjects/${subjectId}`);
    await request(cookie, "DELETE", `/api/tasks/${task.json().data.task.id}`);
    const deleted = await request(cookie, "DELETE", `/api/subjects/${subjectId}`);

    expect(blocked.statusCode).toBe(409);
    expect(blocked.json().error).toMatchObject({ code: "SUBJECT_HAS_TASKS" });
    expect(blocked.json().error.details.taskCount).toBe(1);
    expect(deleted.json().data).toEqual({ deleted: true, id: subjectId });
  });

  it("keeps subject reads and mutations isolated by session ownership", async () => {
    const userA = await register("a@example.com");
    const userB = await register("b@example.com");
    const subject = await createSubject(userA.cookie, "Private");
    const id = subject.json().data.subject.id;

    const get = await request(userB.cookie, "GET", `/api/subjects/${id}`);
    const update = await request(userB.cookie, "PATCH", `/api/subjects/${id}`, { name: "Stolen" });
    const archive = await request(userB.cookie, "POST", `/api/subjects/${id}/archive`);
    const remove = await request(userB.cookie, "DELETE", `/api/subjects/${id}`);

    expect([get, update, archive, remove].map((response) => response.statusCode)).toEqual([404, 404, 404, 404]);
  });

  it("validates subject input, filters, IDs, unknown fields, and authentication", async () => {
    const { cookie } = await register();
    const invalid = await createSubject(cookie, " ", { color: "#00ff00", userId: "someone" });
    const filter = await request(cookie, "GET", "/api/subjects?filter=deleted");
    const id = await request(cookie, "GET", "/api/subjects/not-a-uuid");
    const unauthenticated = await request(null, "GET", "/api/subjects");

    expect(invalid.statusCode).toBe(400);
    expect(filter.statusCode).toBe(400);
    expect(id.statusCode).toBe(400);
    expect(unauthenticated.statusCode).toBe(401);
  });

  it("creates tasks with and without subjects and filters their list", async () => {
    const { cookie } = await register();
    const subject = await createSubject(cookie, "Programming");
    const subjectId = subject.json().data.subject.id;
    const assigned = await createTask(cookie, "Learn React", {
      subjectId,
      priority: "high",
      dueDate: "2026-09-01",
    });
    const unassigned = await createTask(cookie, "Plan week");
    const subjectFilter = await request(cookie, "GET", `/api/tasks?subjectId=${subjectId}`);
    const noneFilter = await request(cookie, "GET", "/api/tasks?subjectId=none");
    const priorityFilter = await request(cookie, "GET", "/api/tasks?priority=high&dueDate=2026-09-01");

    expect(assigned.statusCode).toBe(201);
    expect(assigned.json().data.task).toMatchObject({
      subjectId,
      subject: { id: subjectId, name: "Programming" },
      priority: "high",
    });
    expect(unassigned.json().data.task).toMatchObject({ subjectId: null, subject: null, priority: "medium" });
    expect(subjectFilter.json().data.tasks.map((task) => task.title)).toEqual(["Learn React"]);
    expect(noneFilter.json().data.tasks.map((task) => task.title)).toEqual(["Plan week"]);
    expect(priorityFilter.json().data.tasks).toHaveLength(1);
  });

  it("gets and updates editable task fields without exposing user ownership", async () => {
    const { cookie } = await register();
    const task = await createTask(cookie, "Draft");
    const id = task.json().data.task.id;
    const updated = await request(cookie, "PATCH", `/api/tasks/${id}`, {
      title: "Final draft",
      description: "Plain text",
      priority: "low",
      dueDate: "2026-12-31",
    });
    const detail = await request(cookie, "GET", `/api/tasks/${id}`);

    expect(updated.json().data.task).toMatchObject({
      title: "Final draft",
      description: "Plain text",
      priority: "low",
      dueDate: "2026-12-31",
    });
    expect(detail.json().data.task).not.toHaveProperty("userId");
  });

  it("completes and reopens a task with consistent timestamps", async () => {
    const { cookie } = await register();
    const task = await createTask(cookie, "Vocabulary");
    const id = task.json().data.task.id;
    const completed = await request(cookie, "POST", `/api/tasks/${id}/complete`);
    const activeList = await request(cookie, "GET", "/api/tasks");
    const completedList = await request(cookie, "GET", "/api/tasks?status=completed");
    const reopened = await request(cookie, "POST", `/api/tasks/${id}/reopen`);

    expect(completed.json().data.task.status).toBe("completed");
    expect(completed.json().data.task.completedAt).toBeTruthy();
    expect(activeList.json().data.tasks).toHaveLength(0);
    expect(completedList.json().data.tasks).toHaveLength(1);
    expect(reopened.json().data.task).toMatchObject({ status: "active", completedAt: null });
  });

  it("archives and restores active or completed tasks through explicit transitions", async () => {
    const { cookie } = await register();
    const task = await createTask(cookie, "Archive me");
    const id = task.json().data.task.id;
    const archived = await request(cookie, "POST", `/api/tasks/${id}/archive`);
    const archivedList = await request(cookie, "GET", "/api/tasks?status=archived");
    const restored = await request(cookie, "POST", `/api/tasks/${id}/restore`);
    const invalidRestore = await request(cookie, "POST", `/api/tasks/${id}/restore`);

    expect(archived.json().data.task).toMatchObject({ status: "archived" });
    expect(archived.json().data.task.archivedAt).toBeTruthy();
    expect(archivedList.json().data.tasks).toHaveLength(1);
    expect(restored.json().data.task).toMatchObject({ status: "active", archivedAt: null });
    expect(invalidRestore.statusCode).toBe(409);
  });

  it("permanently deletes only the authenticated user's task", async () => {
    const userA = await register("a@example.com");
    const userB = await register("b@example.com");
    const task = await createTask(userA.cookie, "Private task");
    const id = task.json().data.task.id;
    const denied = await request(userB.cookie, "DELETE", `/api/tasks/${id}`);
    const deleted = await request(userA.cookie, "DELETE", `/api/tasks/${id}`);
    const missing = await request(userA.cookie, "GET", `/api/tasks/${id}`);

    expect(denied.statusCode).toBe(404);
    expect(deleted.json().data).toEqual({ deleted: true, id });
    expect(missing.statusCode).toBe(404);
  });

  it("rejects assigning a task to another user's subject", async () => {
    const userA = await register("a@example.com");
    const userB = await register("b@example.com");
    const subject = await createSubject(userB.cookie, "B's subject");
    const subjectId = subject.json().data.subject.id;
    const create = await createTask(userA.cookie, "Cross-user", { subjectId });
    const ownTask = await createTask(userA.cookie, "Own task");
    const update = await request(userA.cookie, "PATCH", `/api/tasks/${ownTask.json().data.task.id}`, { subjectId });

    expect(create.statusCode).toBe(400);
    expect(update.statusCode).toBe(400);
    expect(create.json().error.code).toBe("SUBJECT_NOT_AVAILABLE");
  });

  it("isolates task lists and detail endpoints between users", async () => {
    const userA = await register("a@example.com");
    const userB = await register("b@example.com");
    const task = await createTask(userA.cookie, "A only");
    await createTask(userB.cookie, "B only");
    const bList = await request(userB.cookie, "GET", "/api/tasks");
    const bGetA = await request(userB.cookie, "GET", `/api/tasks/${task.json().data.task.id}`);

    expect(bList.json().data.tasks.map((item) => item.title)).toEqual(["B only"]);
    expect(bGetA.statusCode).toBe(404);
  });

  it("rejects malformed task input, dates, filters, direct status, and unauthenticated access", async () => {
    const { cookie } = await register();
    const invalid = await createTask(cookie, " ", {
      dueDate: "2026-02-31",
      priority: "urgent",
      status: "completed",
      userId: "someone",
    });
    const filter = await request(cookie, "GET", "/api/tasks?status=deleted");
    const unauthenticated = await request(null, "GET", "/api/tasks");

    expect(invalid.statusCode).toBe(400);
    expect(filter.statusCode).toBe(400);
    expect(unauthenticated.statusCode).toBe(401);
  });

  it("reorders the complete active task list atomically", async () => {
    const { cookie } = await register();
    const one = (await createTask(cookie, "One")).json().data.task;
    const two = (await createTask(cookie, "Two")).json().data.task;
    const three = (await createTask(cookie, "Three")).json().data.task;
    const reordered = await request(cookie, "POST", "/api/tasks/reorder", {
      orderedIds: [three.id, one.id, two.id],
    });
    const invalid = await request(cookie, "POST", "/api/tasks/reorder", {
      orderedIds: [one.id, two.id],
    });

    expect(reordered.json().data.tasks.map((task) => task.title)).toEqual(["Three", "One", "Two"]);
    expect(reordered.json().data.tasks.map((task) => task.sortOrder)).toEqual([0, 1, 2]);
    expect(invalid.statusCode).toBe(409);
  });
});
