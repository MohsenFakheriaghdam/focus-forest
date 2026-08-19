import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { AppProviders } from "../../app/providers/AppProviders.jsx";
import { appRoutes } from "../../app/router/routes.jsx";

const authenticatedUser = {
  id: "71e6b8a5-8f46-49bb-bd3e-d1a28eb76561",
  email: "student@example.com",
  createdAt: "2026-08-20T00:00:00.000Z",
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

function settingsResponse() {
  return jsonResponse({ data: { settings: { theme: "system" } } });
}

function renderRoute(path) {
  const router = createMemoryRouter(appRoutes, { initialEntries: [path] });
  render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>,
  );
  return router;
}

describe("authentication experience", () => {
  it("validates the login form accessibly before submitting", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(unauthenticatedResponse()));
    const user = userEvent.setup();
    renderRoute("/login");

    await user.click(await screen.findByRole("button", { name: "Log in" }));

    expect(screen.getByText("Enter a valid email address.")).toBeInTheDocument();
    expect(screen.getByText("Enter your password.")).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toHaveAttribute("aria-invalid", "true");
  });

  it("logs in and returns to the intended protected route", async () => {
    const fetchMock = vi.fn(async (input, options = {}) => {
      const url = String(input);
      if (url.endsWith("/auth/me")) return unauthenticatedResponse();
      if (url.endsWith("/settings")) return settingsResponse();
      if (url.endsWith("/auth/login") && options.method === "POST") {
        return jsonResponse({ data: { user: authenticatedUser } });
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    const router = renderRoute("/dashboard");

    await user.type(await screen.findByLabelText("Email"), "Student@Example.com");
    await user.type(screen.getByLabelText("Password"), "quiet-forest-2026");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(await screen.findByRole("heading", { name: "Dashboard" })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/dashboard");
  });

  it("renders a safe invalid-credentials error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input) =>
        String(input).endsWith("/auth/me")
          ? unauthenticatedResponse()
          : jsonResponse(
              { error: { code: "INVALID_CREDENTIALS", message: "Email or password is incorrect." } },
              401,
            ),
      ),
    );
    const user = userEvent.setup();
    renderRoute("/login");

    await user.type(await screen.findByLabelText("Email"), "student@example.com");
    await user.type(screen.getByLabelText("Password"), "incorrect-password");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Email or password is incorrect.");
  });

  it("validates registration confirmation and password length", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(unauthenticatedResponse()));
    const user = userEvent.setup();
    renderRoute("/register");

    await user.type(await screen.findByLabelText("Email"), "student@example.com");
    await user.type(screen.getByLabelText("Password"), "short");
    await user.type(screen.getByLabelText("Confirm password"), "different");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(screen.getByText("Password must be at least 10 characters.")).toBeInTheDocument();
    expect(screen.getByText("Passwords do not match.")).toBeInTheDocument();
  });

  it("registers and enters the protected application", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input) =>
        String(input).endsWith("/auth/me")
          ? unauthenticatedResponse()
          : String(input).endsWith("/settings")
            ? settingsResponse()
            : jsonResponse({ data: { user: authenticatedUser } }, 201),
      ),
    );
    const user = userEvent.setup();
    renderRoute("/register");

    await user.type(await screen.findByLabelText("Email"), "student@example.com");
    await user.type(screen.getByLabelText("Password"), "quiet-forest-2026");
    await user.type(screen.getByLabelText("Confirm password"), "quiet-forest-2026");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(await screen.findByRole("heading", { name: "Dashboard" })).toBeInTheDocument();
  });

  it("logs out through the server and removes protected access", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input) =>
        String(input).endsWith("/auth/logout")
          ? jsonResponse({ data: { success: true } })
          : String(input).endsWith("/settings")
            ? settingsResponse()
            : jsonResponse({ data: { user: authenticatedUser } }),
      ),
    );
    const user = userEvent.setup();
    const router = renderRoute("/dashboard");

    await user.click(await screen.findByRole("button", { name: "Log out" }));

    expect(await screen.findByRole("heading", { name: "Welcome back" })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/login");
  });
});
