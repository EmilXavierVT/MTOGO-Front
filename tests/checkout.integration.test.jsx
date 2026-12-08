import { readFileSync } from "node:fs";
import { useState } from "react";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { render } from "./test-utils";
import Checkout from "../app/(pages)/customer/components/Checkout";
import OrderPage from "../app/(pages)/customer/orders/[orderId]/page";
import OrderReceipt from "../app/(pages)/customer/components/OrderReceipt";

const { route, router } = vi.hoisted(() => ({
  route: { orderId: "" }, router: { push: vi.fn(), replace: vi.fn() },
}));
vi.mock("next/navigation", () => ({ useRouter: () => router, useParams: () => ({ orderId: route.orderId }),
  usePathname: () => `/customer/orders/${route.orderId}` }));
vi.mock("next/link", () => ({ default: ({ href, children, ...props }) => <a href={href} {...props}>{children}</a> }));

const fixturePath = process.env.MTOGO_CHECKOUT_FIXTURE;
const nativeFetch = globalThis.fetch;
afterEach(() => vi.unstubAllGlobals());

it.skipIf(!fixturePath)("only a verified selection creates an order and confirmation reloads its saved address", async () => {
  const fixture = JSON.parse(readFileSync(fixturePath, "utf8"));
  const login = await nativeFetch(`${fixture.apiBase}/api/auth/login`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "customer@example.test", password: "IntegrationPassword123!" }),
  });
  expect(login.status).toBe(200);
  const { token } = await login.json();
  const headers = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
  const orderBody = { restaurantId: fixture.restaurantId, products: [{ productId: fixture.productId, quantity: 1 }],
    name: "Ada Customer", phone: "12345678", acceptedTotal: 50, simulatedPaymentResult: "APPROVED" };
  for (const address of ["", "Sortemosevej", "Invented Street 99999"]) {
    const rejected = await nativeFetch(`${fixture.apiBase}/api/customer/orders`, {
      method: "POST", headers, body: JSON.stringify({ ...orderBody, address }),
    });
    expect(rejected.status).toBe(400);
    expect((await rejected.json()).code).toBe("ADDRESS_INVALID");
  }
  const listOrders = async () => {
    const response = await nativeFetch(`${fixture.apiBase}/api/customer/orders`, { headers });
    expect(response.status).toBe(200);
    return response.json();
  };
  expect(await listOrders()).toEqual([]);

  localStorage.setItem("token", token);
  // Forward the browser's same-origin requests to the disposable real Javalin app.
  vi.stubGlobal("fetch", (url, options) => nativeFetch(new URL(url, fixture.apiBase), options));
  router.push.mockImplementation(path => { route.orderId = path.split("/").at(-1); });
  const completed = vi.fn();
  const view = render(<Checkout cart={[{ restaurantId: fixture.restaurantId, quantity: 1,
    dish: { id: fixture.productId, nameDa: "Burger", priceDkkInclVat: 50 } }]}
  restaurant={{ id: fixture.restaurantId, name: "First restaurant" }}
  onCartChange={vi.fn()} onBack={vi.fn()} onComplete={completed} />);
  const user = userEvent.setup();
  const addressInput = () => screen.getByLabelText("Delivery address");
  const pay = () => screen.getByRole("button", { name: /^Pay / });
  await user.type(screen.getByLabelText("Name"), "Ada Customer");
  await user.type(screen.getByLabelText("Phone"), "12345678");
  await user.type(addressInput(), "Sortemosevej");
  await screen.findByRole("button", { name: /Sortemosevej 3450 Allerød/ });
  expect(pay()).toBeDisabled();
  await user.clear(addressInput());
  await user.type(addressInput(), "Nr. Bjertvej");
  await user.click(await screen.findByRole("button", { name: fixture.addressLabel }));
  expect(pay()).toBeEnabled();
  await user.type(addressInput(), "X");
  expect(pay()).toBeDisabled();
  expect(await listOrders()).toEqual([]);
  await user.click(await screen.findByRole("button", { name: fixture.addressLabel }));
  await user.click(pay());
  await waitFor(() => expect(completed).toHaveBeenCalledOnce());
  expect(router.push).toHaveBeenCalledWith(`/customer/orders/${route.orderId}`);
  const saved = await listOrders();
  expect(saved).toHaveLength(1);
  expect(saved[0].deliveryAddress).toBe(fixture.addressLabel);

  view.unmount();
  const confirmation = render(<OrderPage />);
  expect(await screen.findByRole("heading", { name: "Order confirmation" })).toBeInTheDocument();
  expect(within(screen.getByRole("region", { name: "Saved order" })).getByText(fixture.addressLabel)).toBeInTheDocument();
  confirmation.unmount();
  render(<OrderPage />);
  await screen.findByRole("heading", { name: "Order confirmation" });
  expect(screen.getByText(fixture.addressLabel)).toBeInTheDocument();
  expect(await listOrders()).toHaveLength(1);
}, 20000);

it.skipIf(!fixturePath)("a guest checks out against the real backend and sees the response without reading a private order", async () => {
  const fixture = JSON.parse(readFileSync(fixturePath, "utf8"));
  const fetch = vi.fn((url, options) => nativeFetch(new URL(url, fixture.apiBase), options));
  vi.stubGlobal("fetch", fetch);
  function GuestCheckout() {
    const [order, setOrder] = useState(null);
    return order ? <OrderReceipt order={order} guest /> : <Checkout guest
      cart={[{ restaurantId: fixture.restaurantId, quantity: 1,
        dish: { id: fixture.productId, nameDa: "Burger", priceDkkInclVat: 50 } }]}
      restaurant={{ id: fixture.restaurantId, name: "First restaurant" }}
      onCartChange={vi.fn()} onBack={vi.fn()} onComplete={setOrder} />;
  }
  render(<GuestCheckout />);
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Name"), "Guest Customer");
  await user.type(screen.getByLabelText("E-mail"), "guest@example.test");
  await user.type(screen.getByLabelText("Phone"), "+45 12 34 56 78");
  await user.type(screen.getByLabelText("Delivery address"), "Nr. Bjertvej");
  await user.click(await screen.findByRole("button", { name: fixture.addressLabel }));
  await user.click(screen.getByRole("button", { name: /^Pay / }));
  await screen.findByRole("heading", { name: "Order confirmation" });
  expect(screen.getByText("Guest Customer")).toBeInTheDocument();
  expect(screen.getByText(fixture.addressLabel)).toBeInTheDocument();
  expect(screen.getByRole("status")).toHaveTextContent("Awaiting restaurant");
  expect(fetch.mock.calls.filter(([, options]) => options.method === "POST")).toHaveLength(1);
  expect(fetch.mock.calls.every(([, options]) => !Object.hasOwn(options.headers, "Authorization"))).toBe(true);
  expect(fetch.mock.calls.some(([url]) => url.startsWith("/api/customer/orders/"))).toBe(false);
  const orderId = screen.getByText(/^Order reference:/).textContent.split(": ")[1];
  const privateRead = await nativeFetch(`${fixture.apiBase}/api/customer/orders/${encodeURIComponent(orderId)}`);
  expect(privateRead.status).toBe(401);
}, 20000);
