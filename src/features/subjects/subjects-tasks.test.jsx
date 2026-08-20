import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { AppProviders } from "../../app/providers/AppProviders.jsx";
import { appRoutes } from "../../app/router/routes.jsx";
import {
  createDomainApiMock,
  learnReactTask,
  programmingSubject,
} from "../../test/domainApiMock.js";

function renderRoute(path) {
  const router = createMemoryRouter(appRoutes, { initialEntries: [path] });
  render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>,
  );
  return router;
}

describe("subjects experience", () => {
  it("renders subjects with description and aggregate task count", async () => {
    vi.stubGlobal("fetch", createDomainApiMock({ initialSubjects: [{ ...programmingSubject, taskCount: 2 }] }));
    renderRoute("/subjects");

    expect(await screen.findByRole("heading", { name: "Programming" })).toBeInTheDocument();
    expect(screen.getByText("Web development")).toBeInTheDocument();
    expect(screen.getByText("2 tasks")).toBeInTheDocument();
  });

  it("validates and creates a subject through an accessible dialog", async () => {
    vi.stubGlobal("fetch", createDomainApiMock());
    const user = userEvent.setup();
    renderRoute("/subjects");

    const opener = await screen.findByRole("button", { name: "Create subject", exact: true });
    await user.click(opener);
    const dialog = screen.getByRole("dialog", { name: "Create subject" });
    await waitFor(() => expect(within(dialog).getByLabelText("Name")).toHaveFocus());
    await user.click(within(dialog).getByRole("button", { name: "Create subject" }));
    expect(within(dialog).getByText("Enter a subject name.")).toBeInTheDocument();
    await user.type(within(dialog).getByLabelText("Name"), "English");
    await user.selectOptions(within(dialog).getByLabelText("Icon"), "language");
    await user.click(within(dialog).getByRole("button", { name: "Create subject" }));

    expect(await screen.findByRole("heading", { name: "English" })).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await waitFor(() => expect(opener).toHaveFocus());
  });

  it("edits, archives, filters, and restores a subject", async () => {
    vi.stubGlobal("fetch", createDomainApiMock({ initialSubjects: [programmingSubject] }));
    const user = userEvent.setup();
    renderRoute("/subjects");

    await user.click(await screen.findByRole("button", { name: "Edit" }));
    const dialog = screen.getByRole("dialog", { name: "Edit subject" });
    await user.clear(within(dialog).getByLabelText("Name"));
    await user.type(within(dialog).getByLabelText("Name"), "Software");
    await user.click(within(dialog).getByRole("button", { name: "Save changes" }));
    expect(await screen.findByRole("heading", { name: "Software" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Archive" }));
    await user.click(screen.getByRole("button", { name: "Archived" }));
    expect(await screen.findByRole("heading", { name: "Software" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Restore" }));
    await user.click(screen.getByRole("button", { name: "Active" }));
    expect(await screen.findByRole("heading", { name: "Software" })).toBeInTheDocument();
  });

  it("uses a safe delete dialog and blocks subjects that still have tasks", async () => {
    vi.stubGlobal("fetch", createDomainApiMock({ initialSubjects: [{ ...programmingSubject, taskCount: 1 }] }));
    const user = userEvent.setup();
    renderRoute("/subjects");

    await user.click(await screen.findByRole("button", { name: "Delete" }));
    const dialog = screen.getByRole("dialog", { name: "Subject cannot be deleted yet" });
    expect(within(dialog).getByText(/reassign or permanently delete/i)).toBeInTheDocument();
    expect(within(dialog).queryByRole("button", { name: "Delete permanently" })).not.toBeInTheDocument();
  });

  it("confirms permanent subject deletion", async () => {
    vi.stubGlobal("fetch", createDomainApiMock({ initialSubjects: [programmingSubject] }));
    const user = userEvent.setup();
    renderRoute("/subjects");

    await user.click(await screen.findByRole("button", { name: "Delete" }));
    await user.click(screen.getByRole("button", { name: "Delete permanently" }));
    expect(await screen.findByText("Programming deleted.")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Programming" })).not.toBeInTheDocument();
  });

  it("renders a retryable subject error state", async () => {
    vi.stubGlobal("fetch", createDomainApiMock({ failSubjectList: true }));
    renderRoute("/subjects");
    expect(await screen.findByRole("heading", { name: "We could not load subjects" }, { timeout: 4000 })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });
});

describe("tasks experience", () => {
  it("renders task metadata and an explicit completion control", async () => {
    vi.stubGlobal("fetch", createDomainApiMock({ initialSubjects: [programmingSubject], initialTasks: [learnReactTask] }));
    renderRoute("/tasks");

    const heading = await screen.findByRole("heading", { name: "Learn React" });
    const card = heading.closest("section");
    expect(within(card).getByText("Programming")).toBeInTheDocument();
    expect(within(card).getByText("Due 2026-09-01")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Complete Learn React" })).not.toBeChecked();
  });

  it("validates and creates a task with an optional subject", async () => {
    vi.stubGlobal("fetch", createDomainApiMock({ initialSubjects: [programmingSubject] }));
    const user = userEvent.setup();
    renderRoute("/tasks");

    await user.click(await screen.findByRole("button", { name: "Create task", exact: true }));
    const dialog = screen.getByRole("dialog", { name: "Create task" });
    await user.click(within(dialog).getByRole("button", { name: "Create task" }));
    expect(within(dialog).getByText("Enter a task title.")).toBeInTheDocument();
    await user.type(within(dialog).getByLabelText("Title"), "Vocabulary");
    await user.selectOptions(within(dialog).getByLabelText("Subject (optional)"), programmingSubject.id);
    await user.selectOptions(within(dialog).getByLabelText("Priority"), "high");
    await user.type(within(dialog).getByLabelText("Due date (optional)"), "2026-10-02");
    await user.click(within(dialog).getByRole("button", { name: "Create task" }));

    expect(await screen.findByRole("heading", { name: "Vocabulary" })).toBeInTheDocument();
    expect(screen.getByText("Due 2026-10-02")).toBeInTheDocument();
  });

  it("edits task fields", async () => {
    vi.stubGlobal("fetch", createDomainApiMock({ initialSubjects: [programmingSubject], initialTasks: [learnReactTask] }));
    const user = userEvent.setup();
    renderRoute("/tasks");

    await user.click(await screen.findByRole("button", { name: "Edit" }));
    const dialog = screen.getByRole("dialog", { name: "Edit task" });
    await user.clear(within(dialog).getByLabelText("Title"));
    await user.type(within(dialog).getByLabelText("Title"), "Build React app");
    await user.selectOptions(within(dialog).getByLabelText("Priority"), "low");
    await user.click(within(dialog).getByRole("button", { name: "Save changes" }));
    expect(await screen.findByRole("heading", { name: "Build React app" })).toBeInTheDocument();
    expect(screen.getByText("low")).toBeInTheDocument();
  });

  it("completes and reopens a task through checkbox semantics", async () => {
    vi.stubGlobal("fetch", createDomainApiMock({ initialSubjects: [programmingSubject], initialTasks: [learnReactTask] }));
    const user = userEvent.setup();
    renderRoute("/tasks");

    await user.click(await screen.findByRole("checkbox", { name: "Complete Learn React" }));
    await user.click(screen.getByRole("button", { name: "Completed" }));
    const reopen = await screen.findByRole("checkbox", { name: "Reopen Learn React" });
    expect(reopen).toBeChecked();
    await user.click(reopen);
    await user.click(screen.getByRole("button", { name: "Active" }));
    expect(await screen.findByRole("checkbox", { name: "Complete Learn React" })).toBeInTheDocument();
  });

  it("archives, filters, and restores a task", async () => {
    vi.stubGlobal("fetch", createDomainApiMock({ initialSubjects: [programmingSubject], initialTasks: [learnReactTask] }));
    const user = userEvent.setup();
    renderRoute("/tasks");

    await user.click(await screen.findByRole("button", { name: "Archive" }));
    await user.click(screen.getByRole("button", { name: "Archived" }));
    expect(await screen.findByRole("heading", { name: "Learn React" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Restore" }));
    await user.click(screen.getByRole("button", { name: "Active" }));
    expect(await screen.findByRole("heading", { name: "Learn React" })).toBeInTheDocument();
  });

  it("confirms permanent task deletion", async () => {
    vi.stubGlobal("fetch", createDomainApiMock({ initialSubjects: [programmingSubject], initialTasks: [learnReactTask] }));
    const user = userEvent.setup();
    renderRoute("/tasks");

    await user.click(await screen.findByRole("button", { name: "Delete" }));
    expect(screen.getByRole("dialog", { name: "Delete task" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Delete permanently" }));
    expect(await screen.findByText("Learn React deleted.")).toBeInTheDocument();
  });

  it("filters tasks by subject and priority", async () => {
    const unassigned = { ...learnReactTask, id: "55555555-5555-4555-8555-555555555555", title: "Plan week", subjectId: null, priority: "low", sortOrder: 1 };
    vi.stubGlobal("fetch", createDomainApiMock({ initialSubjects: [programmingSubject], initialTasks: [learnReactTask, unassigned] }));
    const user = userEvent.setup();
    renderRoute("/tasks");

    await screen.findByRole("heading", { name: "Learn React" });
    await user.selectOptions(screen.getByLabelText("Subject filter"), "none");
    expect(await screen.findByRole("heading", { name: "Plan week" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Learn React" })).not.toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Priority filter"), "high");
    await waitFor(() => expect(screen.queryByRole("heading", { name: "Plan week" })).not.toBeInTheDocument());
  });

  it("persists active task ordering with keyboard-friendly controls", async () => {
    const second = { ...learnReactTask, id: "66666666-6666-4666-8666-666666666666", title: "Second", sortOrder: 1 };
    vi.stubGlobal("fetch", createDomainApiMock({ initialSubjects: [programmingSubject], initialTasks: [learnReactTask, second] }));
    const user = userEvent.setup();
    renderRoute("/tasks");

    await user.click(await screen.findByRole("button", { name: "Move Second up" }));
    await waitFor(() => {
      const headings = screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent);
      expect(headings.slice(-2)).toEqual(["Second", "Learn React"]);
    });
  });
});
