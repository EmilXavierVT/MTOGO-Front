import { describe, it, expect, vi } from "vitest";
import { screen } from "@testing-library/react";
import { render, selectLanguage } from "./test-utils";
import userEvent from "@testing-library/user-event";
import LogoutButton from "../app/components/LogoutButton";

const replace = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace }),
}));

describe("LogoutButton", () => {
  it.each(["da", "en"])("clears the session but preserves language selection in %s", async (language) => {
    localStorage.setItem("token", "remembered-token");
    localStorage.setItem("role", "ADMIN");
    sessionStorage.setItem("token", "session-token");
    sessionStorage.setItem("role", "CUSTOMER");

    const user = userEvent.setup();
    render(<LogoutButton />, { language: "da" });
    await selectLanguage(user, language);
    const globe = screen.getByRole("combobox", { name: language === "da" ? "Sprog" : "Language" });
    expect(globe.closest("label").nextElementSibling).toBe(screen.getByRole("button", { name: language === "da" ? "Log ud" : "Log out" }));
    await user.click(screen.getByRole("button", { name: language === "da" ? "Log ud" : "Log out" }));

    expect(localStorage.getItem("token")).toBeNull();
    expect(localStorage.getItem("role")).toBeNull();
    expect(sessionStorage.getItem("token")).toBeNull();
    expect(sessionStorage.getItem("role")).toBeNull();
    expect(replace).toHaveBeenCalledWith("/auth/login");
    expect(localStorage.getItem("language")).toBe(language);
  });
});