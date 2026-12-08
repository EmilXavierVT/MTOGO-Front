import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, selectLanguage } from "./test-utils";
import Home from "../app/page";
import CustomerPage from "../app/(pages)/customer/page";
import OrderPage from "../app/(pages)/customer/orders/[orderId]/page";
import RequiredRole from "../app/components/RequiredRole";
import { checkout, getOrder, listOrders, getFeedback, submitFeedback } from "../app/(pages)/customer/ordersApi";

const { router } = vi.hoisted(() => ({ router: { push: vi.fn(), replace: vi.fn() } }));
vi.mock("next/navigation", () => ({ useRouter: () => router, useParams: () => ({ orderId: "guest-order" }),
  usePathname: () => "/customer" }));
vi.mock("next/link", () => ({ default: ({ href, children, ...props }) => <a href={href} {...props}>{children}</a> }));

const address = { id: "address-1", label: "Testvej 2, 6000 Kolding", selectable: true };
const restaurant = { id: "r1", name: "Testkøkkenet", nameEn: "Test Kitchen", address: "Testvej 1" };
const dish = { id: "soup", nameDa: "Suppe", nameEn: "Soup", priceDkkInclVat: 50, available: true };
const savedOrder = { id: "guest-order", status: "PENDING", restaurant, total: 50,
  customerName: "Ada Guest", customerPhone: "+45 (12) 34-56-78", deliveryAddress: address.label,
  lines: [{ productId: "soup", productName: "Gemt suppe", productNameEn: "Saved soup",
    quantity: 1, unitPrice: 50, lineTotal: 50 }] };
const response = (status, body) => ({ ok: status >= 200 && status < 300, status,
  json: async () => body, text: async () => JSON.stringify(body) });
const posts = (fetch) => fetch.mock.calls.filter(([, options]) => options?.method === "POST");
const pay = () => screen.getByRole("button", { name: /^(Pay|Betal) / });

function mockApi(checkoutResponses = []) {
  const fetch = vi.fn(async (url, options = {}) => {
    if (url === "/api/restaurants") return response(200, [restaurant]);
    if (url === "/api/restaurants/r1/menus") return response(200, [{ id: "menu", name: "Frokost", products: [dish] }]);
    if (url.startsWith("/api/customer/addresses?")) return response(200, [address]);
    if (url === "/api/customer/orders" && options.method === "POST") {
      return checkoutResponses.shift() ?? response(201, savedOrder);
    }
    throw new Error(`Unexpected guest request: ${url}`);
  });
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

async function openCheckout(user, language = "en") {
  await user.click(await screen.findByRole("button", { name: new RegExp(language === "da" ? "Testkøkkenet" : "Test Kitchen") }));
  await user.click(await screen.findByRole("button", { name: language === "da" ? "Tilføj Suppe til kurven" : "Add Soup to the cart" }));
  await user.click(screen.getByRole("button", { name: language === "da" ? "Fortsæt til betaling" : "Continue to checkout" }));
}

async function fillDetails(user, language = "en", { email = "ada@example.test", phone = savedOrder.customerPhone } = {}) {
  await user.type(screen.getByLabelText(language === "da" ? "Navn" : "Name"), "Ada Guest");
  if (email) await user.type(screen.getByLabelText("E-mail"), email);
  await user.type(screen.getByLabelText(language === "da" ? "Telefon" : "Phone"), phone);
  await user.type(screen.getByLabelText(language === "da" ? "Leveringsadresse" : "Delivery address"), "Testvej 2");
  await user.click(await screen.findByRole("button", { name: address.label }));
}

beforeEach(() => vi.clearAllMocks());
afterEach(() => vi.unstubAllGlobals());

describe("Guest ordering", () => {
  it.each(["da", "en"])("offers ordering without a login from the home page in %s", (language) => {
    render(<Home />, { language });
    expect(screen.getByRole("link", { name: language === "da" ? "Bestil uden login" : "Order without logging in" }))
      .toHaveAttribute("href", "/customer");
    expect(screen.getByRole("link", { name: language === "da" ? "Log ind" : "Login" })).toHaveAttribute("href", "/auth/login");
  });

  it.each(["da", "en"])("browses and orders anonymously, shows the response, and safely reloads in %s", async (language) => {
    const fetch = mockApi();
    const user = userEvent.setup();
    const view = render(<CustomerPage />, { language });
    await openCheckout(user, language);
    await fillDetails(user, language);
    await user.click(pay());

    const heading = await screen.findByRole("heading", { name: language === "da" ? "Ordrebekræftelse" : "Order confirmation" });
    expect(heading).toHaveFocus();
    expect(screen.getByText(language === "da" ? "Gemt suppe" : "Saved soup")).toBeInTheDocument();
    expect(screen.getByText(address.label)).toBeInTheDocument();
    expect(screen.getByText(language === "da" ? /Gem dit ordrenummer/ : /Save your order reference/)).toBeInTheDocument();
    expect(posts(fetch)).toHaveLength(1);
    const [, options] = posts(fetch)[0];
    expect(JSON.parse(options.body)).toEqual({ restaurantId: "r1", products: [{ productId: "soup", quantity: 1 }],
      name: "Ada Guest", phone: savedOrder.customerPhone, email: "ada@example.test", addressId: address.id,
      acceptedTotal: 50, simulatedPaymentResult: "APPROVED" });
    expect(options.headers).toEqual({ "Content-Type": "application/json" });
    expect(fetch.mock.calls.every(([, options]) => !Object.hasOwn(options.headers, "Authorization"))).toBe(true);
    expect(fetch.mock.calls.some(([url]) => url === "/api/auth/me" || url === "/api/features"
      || url.startsWith("/api/customer/orders/"))).toBe(false);
    expect(router.push).not.toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalled();
    expect(localStorage.length).toBe(1); // Only the existing language preference is stored.
    expect(sessionStorage.length).toBe(0);

    const calls = fetch.mock.calls.length;
    await selectLanguage(user, language === "da" ? "en" : "da");
    expect(screen.getByText(language === "da" ? "Saved soup" : "Gemt suppe")).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledTimes(calls);
    view.unmount();
    render(<CustomerPage />, { language });
    await screen.findByRole("button", { name: new RegExp(language === "da" ? "Testkøkkenet" : "Test Kitchen") });
    expect(screen.queryByText("Ada Guest")).not.toBeInTheDocument();
    expect(screen.getByText(language === "da" ? "Din kurv er tom." : "Your cart is empty.")).toBeInTheDocument();
    expect(posts(fetch)).toHaveLength(1);
  });

  it.each(["da", "en"])("requires a valid guest email and phone before posting in %s", async (language) => {
    const fetch = mockApi();
    const user = userEvent.setup();
    render(<CustomerPage />, { language });
    await openCheckout(user, language);
    await fillDetails(user, language, { email: "", phone: "123" });
    await user.click(pay());
    expect(await screen.findByRole("alert")).toHaveTextContent(language === "da" ? "Udfyld E-mail" : "Enter E-mail");
    expect(screen.getByLabelText("E-mail")).toHaveFocus();
    await user.type(screen.getByLabelText("E-mail"), "ada@invalid");
    await user.click(pay());
    expect(await screen.findByRole("alert")).toHaveTextContent(language === "da" ? "Kontrollér feltet: E-mail." : "Check the field: E-mail.");
    expect(posts(fetch)).toHaveLength(0);
    await user.clear(screen.getByLabelText("E-mail"));
    await user.type(screen.getByLabelText("E-mail"), "ada@example.test");
    await user.click(pay());
    expect(await screen.findByRole("alert")).toHaveTextContent("7–15");
    expect(posts(fetch)).toHaveLength(0);
    const phone = screen.getByLabelText(language === "da" ? "Telefon" : "Phone");
    await user.clear(phone);
    await user.type(phone, savedOrder.customerPhone);
    await user.click(pay());
    await screen.findByRole("heading", { name: language === "da" ? "Ordrebekræftelse" : "Order confirmation" });
    expect(posts(fetch)).toHaveLength(1);
  });

  it("preserves guest details, requires changed-price acceptance, and returns to an empty cart", async () => {
    const fetch = mockApi([response(409, { code: "PRICE_CHANGED", products: [{ productId: "soup", unitPrice: 60 }] }),
      response(201, { ...savedOrder, total: 60 })]);
    const user = userEvent.setup();
    render(<CustomerPage />);
    await openCheckout(user);
    await fillDetails(user);
    await user.click(pay());
    expect(await screen.findByRole("alert")).toHaveTextContent("Prices changed");
    expect(screen.getByLabelText("E-mail")).toHaveValue("ada@example.test");
    expect(pay()).toBeDisabled();
    expect(posts(fetch)).toHaveLength(1);
    await user.click(screen.getByRole("checkbox"));
    await user.dblClick(pay());
    await screen.findByRole("heading", { name: "Order confirmation" });
    expect(posts(fetch).map(([, options]) => JSON.parse(options.body).acceptedTotal)).toEqual([50, 60]);
    await user.click(screen.getByRole("button", { name: "Back to restaurants" }));
    expect(screen.getByText("Your cart is empty.")).toBeInTheDocument();
    expect(posts(fetch)).toHaveLength(2);
  });

  it("retains guest delivery details when payment is declined and allows a deliberate retry", async () => {
    const fetch = mockApi([response(402, { code: "PAYMENT_DECLINED" })]);
    const user = userEvent.setup();
    render(<CustomerPage />);
    await openCheckout(user);
    await fillDetails(user);
    await user.click(pay());
    expect(await screen.findByRole("alert")).toHaveTextContent("No order was created");
    expect(screen.getByLabelText("E-mail")).toHaveValue("ada@example.test");
    expect(screen.getByLabelText("Delivery address")).toHaveValue(address.label);
    expect(pay()).toBeEnabled();
    expect(posts(fetch)).toHaveLength(1);
    await user.click(pay());
    await screen.findByRole("heading", { name: "Order confirmation" });
    expect(posts(fetch)).toHaveLength(2);
  });
});

describe("Guest and account access boundaries", () => {
  it("keeps order reads, history and feedback authenticated", async () => {
    const fetch = mockApi();
    for (const request of [() => getOrder("guest-order"), () => listOrders(),
      () => getFeedback("guest-order"), () => submitFeedback("guest-order", {})]) {
      await expect(request()).rejects.toMatchObject({ status: 401, code: "SIGN_IN_REQUIRED" });
    }
    expect(fetch).not.toHaveBeenCalled();
  });

  it("does not retry a rejected account checkout anonymously", async () => {
    localStorage.setItem("token", "expired-token");
    const fetch = vi.fn().mockResolvedValue(response(401, { code: "SIGN_IN_REQUIRED" }));
    vi.stubGlobal("fetch", fetch);
    await expect(checkout({})).rejects.toMatchObject({ status: 401 });
    expect(fetch).toHaveBeenCalledOnce();
    expect(fetch.mock.calls[0][1].headers.Authorization).toBe("Bearer expired-token");
  });

  it.each(["COURIER", "RESTAURANT_OWNER", "ADMIN"])("continues to require login for %s even with allowGuest", async (role) => {
    const fetch = mockApi();
    render(<RequiredRole role={role} allowGuest><p>Private content</p></RequiredRole>);
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/auth/login"));
    expect(screen.queryByText("Private content")).not.toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("does not expose a guest order by visiting the account confirmation URL", async () => {
    const fetch = mockApi();
    render(<OrderPage />);
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/auth/login"));
    expect(screen.queryByText("Ada Guest")).not.toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
  });

  it.each([["COURIER", "/courier"], ["RESTAURANT_OWNER", "/restaurant-owner"], ["ADMIN", "/admin"]])(
    "still redirects a signed-in %s away from customer ordering", async (role, destination) => {
      localStorage.setItem("token", "account-token");
      const fetch = vi.fn().mockResolvedValue(response(200, { role }));
      vi.stubGlobal("fetch", fetch);
      render(<CustomerPage />);
      await waitFor(() => expect(router.replace).toHaveBeenCalledWith(destination));
      expect(fetch).toHaveBeenCalledOnce();
      expect(screen.queryByRole("button", { name: /Test Kitchen/ })).not.toBeInTheDocument();
    },
  );

  it("clears an expired account and allows guest browsing without reusing its token", async () => {
    for (const store of [localStorage, sessionStorage]) {
      store.setItem("token", "expired-token");
      store.setItem("role", "CUSTOMER");
    }
    const guestFetch = mockApi();
    const fetch = vi.fn((url, options) => url === "/api/auth/me"
      ? Promise.resolve(response(401, {})) : guestFetch(url, options));
    vi.stubGlobal("fetch", fetch);
    render(<CustomerPage />);
    await screen.findByRole("button", { name: /Test Kitchen/ });
    expect(router.replace).not.toHaveBeenCalled();
    expect(guestFetch).toHaveBeenCalledWith("/api/restaurants", { method: "GET", headers: {} });
    for (const store of [localStorage, sessionStorage]) {
      expect(store.getItem("token")).toBeNull();
      expect(store.getItem("role")).toBeNull();
    }
  });
});
