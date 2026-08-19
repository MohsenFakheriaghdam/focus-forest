import { MemoryRouter, Route, Routes } from "react-router-dom";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ProtectedRoute } from "./ProtectedRoute.jsx";
import { ACCESS_STATE } from "./accessState.js";

function renderBoundary(access) {
  return render(
    <MemoryRouter initialEntries={["/private"]}>
      <Routes>
        <Route element={<ProtectedRoute access={access} />}>
          <Route path="/private" element={<p>Protected content</p>} />
        </Route>
        <Route path="/login" element={<p>Login boundary</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("ProtectedRoute", () => {
  it("keeps the foundation pass-through explicit until authentication exists", () => {
    renderBoundary(ACCESS_STATE.UNCONFIGURED);
    expect(screen.getByText("Protected content")).toBeInTheDocument();
  });

  it("redirects denied access to the login boundary", () => {
    renderBoundary(ACCESS_STATE.DENIED);
    expect(screen.getByText("Login boundary")).toBeInTheDocument();
    expect(screen.queryByText("Protected content")).not.toBeInTheDocument();
  });
});
