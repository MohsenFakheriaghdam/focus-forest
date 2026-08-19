import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DEFAULT_SETTINGS } from "../../../shared/settings.js";
import { AppProviders } from "../../app/providers/AppProviders.jsx";
import { appRoutes } from "../../app/router/routes.jsx";
import { formatUserDate, formatUserTime } from "../../utils/dateTime.js";

const authenticatedUser = {
  id: "71e6b8a5-8f46-49bb-bd3e-d1a28eb76561",
  email: "student@example.com",
  createdAt: "2026-08-20T00:00:00.000Z",
};

const savedSettings = {
  id: "f8aed062-b2a2-4651-91e4-1a1ab0acfd26",
  ...DEFAULT_SETTINGS,
  createdAt: "2026-08-20T00:00:00.000Z",
  updatedAt: "2026-08-20T00:00:00.000Z",
};

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    headers: { "content-type": "application/json" },
    status,
  });
}

function unauthenticatedResponse() {
  return jsonResponse(
    { error: { code: "UNAUTHENTICATED", message: "Authentication is required." } },
    401,
  );
}

function createApiMock({ initialSettings = savedSettings, patch } = {}) {
  let settings = { ...initialSettings };

  return vi.fn(async (input, options = {}) => {
    const url = String(input);
    if (url.endsWith("/auth/me")) {
      return jsonResponse({ data: { user: authenticatedUser } });
    }
    if (url.endsWith("/settings") && options.method === "PATCH") {
      const changes = JSON.parse(options.body);
      if (patch) return patch(changes, settings);
      settings = { ...settings, ...changes, updatedAt: "2026-08-20T01:00:00.000Z" };
      return jsonResponse({ data: { settings } });
    }
    if (url.endsWith("/settings")) {
      return jsonResponse({ data: { settings } });
    }
    throw new Error(`Unexpected request: ${url}`);
  });
}

function renderSettings() {
  const router = createMemoryRouter(appRoutes, { initialEntries: ["/settings"] });
  render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>,
  );
  return router;
}

describe("settings experience", () => {
  it("shows a settings loading state while server preferences are pending", async () => {
    let resolveSettings;
    const pendingSettings = new Promise((resolve) => {
      resolveSettings = resolve;
    });
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input) =>
        String(input).endsWith("/auth/me")
          ? jsonResponse({ data: { user: authenticatedUser } })
          : pendingSettings,
      ),
    );
    renderSettings();

    expect(await screen.findByText("Loading settings…")).toBeInTheDocument();
    resolveSettings(jsonResponse({ data: { settings: savedSettings } }));
    expect(await screen.findByLabelText("Theme")).toBeInTheDocument();
  });

  it("renders all persisted settings sections and values", async () => {
    vi.stubGlobal("fetch", createApiMock());
    renderSettings();

    expect(await screen.findByRole("heading", { name: "Settings" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Appearance" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Time & Date" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Study Goals" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Focus Timer Defaults" })).toBeInTheDocument();
    expect(screen.getByLabelText("Daily study goal (minutes)")).toHaveValue(180);
  });

  it("applies a theme immediately and saves the confirmed preference", async () => {
    const fetchMock = createApiMock();
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    renderSettings();

    await user.selectOptions(await screen.findByLabelText("Theme"), "dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(screen.getByText("Unsaved changes")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(await screen.findByText("Saved")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(/\/settings$/),
      expect.objectContaining({ body: JSON.stringify({ theme: "dark" }), method: "PATCH" }),
    );
  });

  it("updates study goals and Pomodoro defaults in a partial save", async () => {
    const fetchMock = createApiMock();
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    renderSettings();

    await user.clear(await screen.findByLabelText("Daily study goal (minutes)"));
    await user.type(screen.getByLabelText("Daily study goal (minutes)"), "240");
    await user.clear(screen.getByLabelText("Focus duration (minutes)"));
    await user.type(screen.getByLabelText("Focus duration (minutes)"), "50");
    await user.clear(screen.getByLabelText("Long break interval"));
    await user.type(screen.getByLabelText("Long break interval"), "3");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => expect(screen.getByText("Saved")).toBeInTheDocument());
    const patchCall = fetchMock.mock.calls.find(([, options]) => options?.method === "PATCH");
    expect(JSON.parse(patchCall[1].body)).toEqual({
      dailyStudyGoalMinutes: 240,
      defaultFocusDurationMinutes: 50,
      longBreakInterval: 3,
    });
  });

  it("shows accessible validation and keeps invalid values unsaved", async () => {
    const fetchMock = createApiMock();
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    renderSettings();

    const focusInput = await screen.findByLabelText("Focus duration (minutes)");
    await user.clear(focusInput);
    await user.type(focusInput, "181");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(screen.getByText("Focus duration cannot exceed 180 minutes.")).toBeInTheDocument();
    expect(focusInput).toHaveAttribute("aria-invalid", "true");
    expect(fetchMock.mock.calls.some(([, options]) => options?.method === "PATCH")).toBe(false);
  });

  it("disables duplicate submissions and reports the saving state", async () => {
    let resolvePatch;
    const patchPromise = new Promise((resolve) => {
      resolvePatch = resolve;
    });
    vi.stubGlobal("fetch", createApiMock({ patch: () => patchPromise }));
    const user = userEvent.setup();
    renderSettings();

    await user.clear(await screen.findByLabelText("Weekly study goal (minutes)"));
    await user.type(screen.getByLabelText("Weekly study goal (minutes)"), "1200");
    const saveButton = screen.getByRole("button", { name: "Save changes" });
    await user.click(saveButton);

    expect(saveButton).toBeDisabled();
    expect(screen.getAllByText("Saving…").length).toBeGreaterThan(0);
    resolvePatch(jsonResponse({ data: { settings: { ...savedSettings, weeklyStudyGoalMinutes: 1200 } } }));
    expect(await screen.findByText("Saved")).toBeInTheDocument();
  });

  it("renders a safe server error and preserves unsaved form values", async () => {
    vi.stubGlobal(
      "fetch",
      createApiMock({
        patch: () => jsonResponse(
          { error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred." } },
          500,
        ),
      }),
    );
    const user = userEvent.setup();
    renderSettings();

    const goal = await screen.findByLabelText("Daily study goal (minutes)");
    await user.clear(goal);
    await user.type(goal, "300");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Settings could not be saved right now.",
    );
    expect(goal).toHaveValue(300);
    expect(screen.getByText("Unsaved changes")).toBeInTheDocument();
  });

  it("confirms and persists reset defaults without replacing the settings record", async () => {
    const fetchMock = createApiMock({
      initialSettings: { ...savedSettings, theme: "dark", dailyStudyGoalMinutes: 45 },
    });
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const user = userEvent.setup();
    renderSettings();

    await user.click(await screen.findByRole("button", { name: "Reset to defaults" }));

    expect(window.confirm).toHaveBeenCalledOnce();
    expect(await screen.findByText("Saved")).toBeInTheDocument();
    expect(screen.getByLabelText("Daily study goal (minutes)")).toHaveValue(180);
    const patchCall = fetchMock.mock.calls.find(([, options]) => options?.method === "PATCH");
    expect(JSON.parse(patchCall[1].body)).toEqual(DEFAULT_SETTINGS);
  });

  it("tracks unsaved changes and clears the dirty state after reverting", async () => {
    vi.stubGlobal("fetch", createApiMock());
    const user = userEvent.setup();
    renderSettings();

    const goal = await screen.findByLabelText("Daily study goal (minutes)");
    await user.clear(goal);
    await user.type(goal, "181");
    expect(screen.getByText("Unsaved changes")).toBeInTheDocument();
    await user.clear(goal);
    await user.type(goal, "180");
    expect(screen.getByText("All changes saved")).toBeInTheDocument();
  });

  it("redirects an unauthenticated settings request to login", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(unauthenticatedResponse()));
    const router = renderSettings();

    expect(await screen.findByRole("heading", { name: "Welcome back" })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/login");
  });

  it("formats dates and times with persisted timezone and format choices", () => {
    const instant = "2026-08-20T00:30:00.000Z";
    const preferences = {
      ...DEFAULT_SETTINGS,
      timezone: "America/New_York",
      dateFormat: "DD/MM/YYYY",
      timeFormat: "12h",
    };

    expect(formatUserDate(instant, preferences)).toBe("19/08/2026");
    expect(formatUserTime(instant, preferences)).toMatch(/^08:30 PM$/);
  });
});
