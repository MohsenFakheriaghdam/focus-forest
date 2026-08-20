import { vi } from "vitest";

export const testUser = {
  id: "71e6b8a5-8f46-49bb-bd3e-d1a28eb76561",
  email: "student@example.com",
  createdAt: "2026-08-20T00:00:00.000Z",
};

export const programmingSubject = {
  id: "11111111-1111-4111-8111-111111111111",
  name: "Programming",
  description: "Web development",
  icon: "code",
  color: "blue",
  isArchived: false,
  sortOrder: 0,
  taskCount: 0,
  createdAt: "2026-08-20T00:00:00.000Z",
  updatedAt: "2026-08-20T00:00:00.000Z",
  archivedAt: null,
};

export const learnReactTask = {
  id: "22222222-2222-4222-8222-222222222222",
  subjectId: programmingSubject.id,
  title: "Learn React",
  description: "Read the guide",
  status: "active",
  priority: "high",
  dueDate: "2026-09-01",
  sortOrder: 0,
  createdAt: "2026-08-20T00:00:00.000Z",
  updatedAt: "2026-08-20T00:00:00.000Z",
  completedAt: null,
  archivedAt: null,
};

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    headers: { "content-type": "application/json" },
    status,
  });
}

function subjectForTask(task, subjects) {
  const subject = subjects.find((item) => item.id === task.subjectId);
  return subject
    ? { id: subject.id, name: subject.name, icon: subject.icon, color: subject.color, isArchived: subject.isArchived }
    : null;
}

export function createDomainApiMock({
  initialSubjects = [],
  initialTasks = [],
  failSubjectList = false,
  failTaskList = false,
} = {}) {
  let subjects = initialSubjects.map((subject) => ({ ...subject }));
  let tasks = initialTasks.map((task) => ({ ...task }));
  let nextSubject = 3;
  let nextTask = 4;

  return vi.fn(async (input, options = {}) => {
    const url = new URL(String(input), "http://localhost");
    const path = url.pathname.replace(/^\/api/, "");
    const method = options.method ?? "GET";
    const body = options.body ? JSON.parse(options.body) : undefined;

    if (path === "/auth/me") return jsonResponse({ data: { user: testUser } });
    if (path === "/settings") return jsonResponse({ data: { settings: { theme: "system", dateFormat: "YYYY-MM-DD" } } });

    if (path === "/subjects" && method === "GET") {
      if (failSubjectList) return jsonResponse({ error: { code: "INTERNAL_ERROR", message: "Unexpected" } }, 500);
      const filter = url.searchParams.get("filter") ?? "active";
      const filtered = subjects.filter((subject) => filter === "all" || subject.isArchived === (filter === "archived"));
      return jsonResponse({ data: { subjects: filtered } });
    }
    if (path === "/subjects" && method === "POST") {
      const subject = {
        ...programmingSubject,
        ...body,
        id: `33333333-3333-4333-8333-${String(nextSubject++).padStart(12, "0")}`,
        description: body.description ?? null,
        taskCount: 0,
      };
      subjects.push(subject);
      return jsonResponse({ data: { subject } }, 201);
    }

    const subjectMatch = /^\/subjects\/([^/]+)(?:\/(archive|restore))?$/.exec(path);
    if (subjectMatch) {
      const [, id, action] = subjectMatch;
      const index = subjects.findIndex((subject) => subject.id === id);
      if (index < 0) return jsonResponse({ error: { code: "SUBJECT_NOT_FOUND", message: "Subject was not found." } }, 404);
      if (method === "PATCH") subjects[index] = { ...subjects[index], ...body };
      if (action === "archive") subjects[index] = { ...subjects[index], isArchived: true, archivedAt: "2026-08-21T00:00:00.000Z" };
      if (action === "restore") subjects[index] = { ...subjects[index], isArchived: false, archivedAt: null };
      if (method === "DELETE") {
        if (subjects[index].taskCount > 0) return jsonResponse({ error: { code: "SUBJECT_HAS_TASKS", message: "This subject still has tasks." } }, 409);
        subjects.splice(index, 1);
        return jsonResponse({ data: { deleted: true, id } });
      }
      return jsonResponse({ data: { subject: subjects[index] } });
    }

    if (path === "/tasks" && method === "GET") {
      if (failTaskList) return jsonResponse({ error: { code: "INTERNAL_ERROR", message: "Unexpected" } }, 500);
      const status = url.searchParams.get("status") ?? "active";
      const subjectId = url.searchParams.get("subjectId");
      const priority = url.searchParams.get("priority");
      const dueDate = url.searchParams.get("dueDate");
      const filtered = tasks
        .filter((task) => status === "all" || task.status === status)
        .filter((task) => !subjectId || (subjectId === "none" ? !task.subjectId : task.subjectId === subjectId))
        .filter((task) => !priority || task.priority === priority)
        .filter((task) => !dueDate || task.dueDate === dueDate)
        .sort((left, right) => left.sortOrder - right.sortOrder)
        .map((task) => ({ ...task, subject: subjectForTask(task, subjects) }));
      return jsonResponse({ data: { tasks: filtered } });
    }
    if (path === "/tasks" && method === "POST") {
      const task = {
        ...learnReactTask,
        ...body,
        id: `44444444-4444-4444-8444-${String(nextTask++).padStart(12, "0")}`,
        subjectId: body.subjectId ?? null,
        description: body.description ?? null,
        dueDate: body.dueDate ?? null,
        priority: body.priority ?? "medium",
        sortOrder: tasks.length,
        subject: subjectForTask(body, subjects),
      };
      tasks.push(task);
      return jsonResponse({ data: { task } }, 201);
    }
    if (path === "/tasks/reorder" && method === "POST") {
      body.orderedIds.forEach((id, sortOrder) => {
        const task = tasks.find((item) => item.id === id);
        if (task) task.sortOrder = sortOrder;
      });
      return jsonResponse({ data: { tasks: body.orderedIds.map((id) => tasks.find((task) => task.id === id)) } });
    }

    const taskMatch = /^\/tasks\/([^/]+)(?:\/(complete|reopen|archive|restore))?$/.exec(path);
    if (taskMatch) {
      const [, id, action] = taskMatch;
      const index = tasks.findIndex((task) => task.id === id);
      if (index < 0) return jsonResponse({ error: { code: "TASK_NOT_FOUND", message: "Task was not found." } }, 404);
      if (method === "PATCH") tasks[index] = { ...tasks[index], ...body };
      if (action === "complete") tasks[index] = { ...tasks[index], status: "completed", completedAt: "2026-08-21T00:00:00.000Z" };
      if (action === "reopen") tasks[index] = { ...tasks[index], status: "active", completedAt: null };
      if (action === "archive") tasks[index] = { ...tasks[index], status: "archived", archivedAt: "2026-08-21T00:00:00.000Z" };
      if (action === "restore") tasks[index] = { ...tasks[index], status: "active", archivedAt: null, completedAt: null };
      if (method === "DELETE") {
        tasks.splice(index, 1);
        return jsonResponse({ data: { deleted: true, id } });
      }
      return jsonResponse({ data: { task: { ...tasks[index], subject: subjectForTask(tasks[index], subjects) } } });
    }

    throw new Error(`Unexpected request: ${method} ${path}`);
  });
}
