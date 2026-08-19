import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AppErrorBoundary } from "./AppErrorBoundary.jsx";
import { AppProviders } from "./providers/AppProviders.jsx";
import { appRoutes } from "./router/routes.jsx";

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
  it("renders the Focus Forest home foundation", () => {
    renderRoute("/");
    expect(screen.getByRole("heading", { name: /a calmer place/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /explore the foundation/i })).toHaveAttribute("href", "/dashboard");
  });

  it("renders the expected application route inside the app shell", () => {
    renderRoute("/focus");
    expect(screen.getByRole("heading", { name: "Focus" })).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Application navigation" })).toBeInTheDocument();
    expect(screen.getByText(/no focus functionality yet/i)).toBeInTheDocument();
  });
});
