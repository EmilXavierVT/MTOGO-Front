import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen } from "@testing-library/react";
import { render, selectLanguage } from "./test-utils";
import userEvent from "@testing-library/user-event";
import RegisterPage from "../app/auth/register/page";
import LoginPage from "../app/auth/login/page";

const push = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace: vi.fn() }),
}));
vi.mock("next/link", () => ({
  default: ({ href, children }) => <a href={href}>{children}</a>,
}));

function mockLoginResponse(status, body) {
  global.fetch = vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  });
}

async function login(email, password, remember = true) {
  const user = userEvent.setup();
  render(<LoginPage />, { language: "da" });
  await user.type(screen.getByLabelText("E-mail"), email);
  await user.type(screen.getByLabelText("Adgangskode"), password);
  if (!remember) {
    await user.click(screen.getByRole("checkbox"));
  }
  await user.click(screen.getByRole("button", { name: "Log ind" }));
}

describe("LoginPage", () => {
  beforeEach(() => push.mockClear());

  const roles = [
    ["CUSTOMER", "/customer"],
    ["COURIER", "/courier"],
    ["RESTAURANT_OWNER", "/restaurant-owner"],
    ["ADMIN", "/admin"],
  ];

  for (const [role, path] of roles) {
    it(`sends ${role} to ${path} after login`, async () => {
      mockLoginResponse(200, { token: "t", user: { role } });
      await login("a@test.dk", "password123");
      expect(push).toHaveBeenCalledWith(path);
    });
  }

  it("shows an error and stores nothing when credentials aren't valid", async () => {
    mockLoginResponse(401, { error: "Invalid email or password" });
    await login("a@test.dk", "wrong");
    expect(
      await screen.findByText("Forkert e-mail eller adgangskode."),
    ).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
    expect(localStorage.getItem("token")).toBeNull();
  });

  it("replaces the remembered account when a new user logs in", async () => {
    localStorage.setItem("token", "admin-token");
    localStorage.setItem("role", "ADMIN");
    mockLoginResponse(200, {
      token: "customer-token",
      user: { role: "CUSTOMER" },
    });

    await login("c@test.dk", "password123", false);

    expect(localStorage.getItem("token")).toBeNull();
    expect(sessionStorage.getItem("token")).toBe("customer-token");
    expect(push).toHaveBeenCalledWith("/customer");
  });
});


describe("Authentication language selection", () => {
  it("keeps login inputs and translates an existing credential error when the globe changes language", async () => {
    mockLoginResponse(401, { code: "INVALID_CREDENTIALS", error: "Raw backend message" });
    const user = userEvent.setup();
    await login("a@test.dk", "wrong-password");
    expect(await screen.findByRole("alert")).toHaveTextContent("Forkert e-mail eller adgangskode.");
    await selectLanguage(user, "en");
    expect(screen.getByLabelText("E-mail")).toHaveValue("a@test.dk");
    expect(screen.getByLabelText("Password")).toHaveValue("wrong-password");
    expect(screen.getByRole("alert")).toHaveTextContent("Invalid email or password.");
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  it.each(["da", "en"])("registers in %s while preserving entered details across language selection", async (language) => {
    mockLoginResponse(201, {});
    const user = userEvent.setup();
    render(<RegisterPage />, { language: "da" });
    await user.type(screen.getByLabelText("Fulde navn"), "Ada Jensen");
    await user.type(screen.getByLabelText("E-mail"), "ada@example.test");
    await user.type(screen.getByLabelText("Adgangskode"), "Password123!");
    await selectLanguage(user, language);
    expect(screen.getByLabelText(language === "da" ? "Fulde navn" : "Full name")).toHaveValue("Ada Jensen");
    expect(screen.getByLabelText(language === "da" ? "Adgangskode" : "Password")).toHaveValue("Password123!");
    await user.click(screen.getByRole("button", { name: language === "da" ? "Opret konto" : "Create account" }));
    expect(await screen.findByRole("status")).toHaveTextContent(language === "da" ? "Din konto er oprettet." : "Account created successfully");
    expect(global.fetch).toHaveBeenCalledWith("/api/auth/register", expect.objectContaining({
      method: "POST", body: JSON.stringify({ name: "Ada Jensen", email: "ada@example.test", password: "Password123!" }),
    }));
  });
});
