import { MemoryRouter, Route, Routes } from "react-router-dom";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useCurrentUser } from "../../features/auth/auth.queries.js";
import { ProtectedRoute } from "./ProtectedRoute.jsx";

vi.mock("../../features/auth/auth.queries.js", () => ({
  useCurrentUser: vi.fn(),
}));

function renderBoundary() {
  return render(
    <MemoryRouter initialEntries={["/private?view=week"]}>
      <Routes>
        <Route element={<ProtectedRoute />}>
          <Route path="/private" element={<p>Protected content</p>} />
        </Route>
        <Route path="/login" element={<p>Login boundary</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("ProtectedRoute", () => {
  beforeEach(() => {
    useCurrentUser.mockReset();
  });

  it("shows a session loading state before protected content", () => {
    useCurrentUser.mockReturnValue({ isPending: true });
    renderBoundary();

    expect(screen.getByText("Checking your session…")).toBeInTheDocument();
    expect(screen.queryByText("Protected content")).not.toBeInTheDocument();
  });

  it("redirects unauthenticated visitors to login", () => {
    useCurrentUser.mockReturnValue({ data: null, isError: false, isPending: false });
    renderBoundary();

    expect(screen.getByText("Login boundary")).toBeInTheDocument();
    expect(screen.queryByText("Protected content")).not.toBeInTheDocument();
  });

  it("renders protected content for a server-authenticated user", () => {
    useCurrentUser.mockReturnValue({
      data: { id: "user-1", email: "student@example.com" },
      isError: false,
      isPending: false,
    });
    renderBoundary();

    expect(screen.getByText("Protected content")).toBeInTheDocument();
  });

  it("shows a safe error state when session verification fails", () => {
    const refetch = vi.fn();
    useCurrentUser.mockReturnValue({ isError: true, isPending: false, refetch });
    renderBoundary();

    expect(screen.getByText("We could not check your session")).toBeInTheDocument();
    expect(screen.queryByText("Protected content")).not.toBeInTheDocument();
  });
});
