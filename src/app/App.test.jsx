import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AppErrorBoundary } from "./AppErrorBoundary.jsx";
import { AppProviders } from "./providers/AppProviders.jsx";
import { appRoutes } from "./router/routes.jsx";

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    headers: { "content-type": "application/json" },
    status,
  });
}

function renderRoute(path) {
  const router = createMemoryRouter(appRoutes, { initialEntries: [path] });
  return render(
    <AppErrorBoundary>
      <AppProviders>
        <RouterProvider router={router} />
      </AppProviders>
    </AppErrorBoundary>,
  );
}

describe("application", () => {
  it("renders the Focus Forest public home", () => {
    renderRoute("/");
    expect(screen.getByRole("heading", { name: /a calmer place/i })).toBeInTheDocument();
  });

  it("renders an application route after server authentication", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input) =>
        String(input).endsWith("/settings")
          ? jsonResponse({ data: { settings: { theme: "system" } } })
          : jsonResponse({
              data: { user: { id: "user-1", email: "student@example.com" } },
            }),
      ),
    );
    renderRoute("/focus");

    expect(await screen.findByRole("heading", { name: "Focus" })).toBeInTheDocument();
    expect(screen.getAllByText("student@example.com")).toHaveLength(2);
  });
});
