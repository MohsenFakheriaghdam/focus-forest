import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ThemeControl } from "../../components/ThemeControl.jsx";
import { ThemeProvider } from "./ThemeProvider.jsx";
import { THEME_STORAGE_KEY } from "./theme.js";

describe("ThemeProvider", () => {
  it("switches and persists the selected theme", async () => {
    const user = userEvent.setup();
    render(
      <ThemeProvider initialTheme="light">
        <ThemeControl />
      </ThemeProvider>,
    );

    await user.selectOptions(screen.getByLabelText("Theme"), "dark");

    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
    expect(document.documentElement).toHaveAttribute("data-theme-preference", "dark");
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
  });
});
