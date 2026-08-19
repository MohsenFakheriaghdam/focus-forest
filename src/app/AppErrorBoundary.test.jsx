import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { AppErrorBoundary } from "./AppErrorBoundary.jsx";

describe("AppErrorBoundary", () => {
  it("shows a safe fallback and can retry rendering", async () => {
    const user = userEvent.setup();
    let shouldThrow = true;
    const onError = vi.fn();

    function FlakyContent() {
      if (shouldThrow) throw new Error("Internal detail");
      return <p>Content restored</p>;
    }

    render(
      <AppErrorBoundary onError={onError} onRetry={() => { shouldThrow = false; }}>
        <FlakyContent />
      </AppErrorBoundary>,
    );

    expect(screen.getByRole("alert")).toHaveTextContent("Focus Forest needs a moment");
    expect(screen.queryByText("Internal detail")).not.toBeInTheDocument();
    expect(onError).toHaveBeenCalledOnce();

    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(screen.getByText("Content restored")).toBeInTheDocument();
  });
});
