import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AdminPage from "../app/(pages)/admin/page";
import { render } from "./test-utils";

const { router } = vi.hoisted(() => ({ router: { replace: vi.fn() } }));
vi.mock("next/navigation", () => ({ useRouter: () => router, usePathname: () => "/admin" }));

const order = {
  id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
  restaurant: { name: "Havnekøkkenet", nameEn: "Harbour Kitchen" },
  customerName: "Anna Jensen",
  total: 179.50,
  status: "PENDING",
};

function response(body, status = 200) {
  return { ok: status === 200, status, json: async () => body };
}

function page(orders, nextCursor = null, previousCursor = null) {
  return response({ orders, nextCursor, previousCursor });
}

function mockApi(role, orders = vi.fn()) {
  const fetch = vi.fn(async (url, options) => {
    if (url === "/api/auth/me") return response({ role });
    if (url === "/api/features") return response({});
    if (url === "/api/admin/orders" || url.startsWith("/api/admin/orders?")) return orders(options);
    throw new Error(`Unexpected request: ${url}`);
  });
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

beforeEach(() => {
  router.replace.mockClear();
  sessionStorage.setItem("token", "session-token");
});

afterEach(() => vi.unstubAllGlobals());

it("shows all orders and refreshes the current status for an authenticated admin", async () => {
  const guest = { ...order, id: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb", customerName: null, status: "CLAIMED" };
  const orders = vi.fn()
    .mockResolvedValueOnce(page([order, guest]))
    .mockResolvedValueOnce(page([{ ...order, status: "DELIVERED" }, guest]));
  const fetch = mockApi("ADMIN", orders);
  const user = userEvent.setup();
  render(<AdminPage />, { language: "da" });

  const navigation = await screen.findByRole("navigation", { name: "Administration" });
  expect(within(navigation).getByRole("link", { name: "Administration", current: "page" })).toHaveAttribute("href", "/admin");
  expect(within(navigation).getByRole("button", { name: "Log ud" })).toBeVisible();

  const table = await screen.findByRole("table", { name: "Alle ordrer" });
  const firstRow = within(table).getByRole("row", { name: /Ordre aaaaaaaa/ });
  expect(firstRow).toHaveTextContent("Havnekøkkenet");
  expect(firstRow).toHaveTextContent("Anna Jensen");
  expect(firstRow).toHaveTextContent("179,50");
  expect(firstRow).toHaveTextContent("Afventer restaurant");
  expect(within(table).getByRole("row", { name: /Ordre bbbbbbbb/ })).toHaveTextContent("Ikke angivet");
  expect(within(table).getByText("Overtaget af bud")).toBeInTheDocument();

  expect(fetch).toHaveBeenCalledWith("/api/admin/orders", expect.objectContaining({
    cache: "no-store",
    headers: { Authorization: "Bearer session-token" },
  }));
  await user.click(screen.getByRole("button", { name: "Opdatér ordrer" }));
  expect(await screen.findByText("Leveret")).toBeInTheDocument();
});

it("allows retry after a failed request and distinguishes an empty list", async () => {
  const orders = vi.fn().mockResolvedValueOnce(response({}, 500)).mockResolvedValueOnce(page([]));
  mockApi("ADMIN", orders);
  const user = userEvent.setup();
  render(<AdminPage />);

  expect(await screen.findByRole("alert")).toHaveTextContent("Could not load orders");
  await user.click(screen.getByRole("button", { name: "Refresh orders" }));
  expect(await screen.findByText("No orders yet.")).toBeInTheDocument();
  expect(screen.queryByRole("alert")).toBeNull();
});

it("uses the returned cursor to move between pages", async () => {
  const olderOrder = { ...order, id: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb", customerName: "Older customer" };
  const nextCursor = `2026-01-01T10:00:00.123456,${order.id}`;
  const previousCursor = `2026-01-01T10:00:00.123456,${olderOrder.id}`;
  const orders = vi.fn()
    .mockResolvedValueOnce(page([order], nextCursor))
    .mockResolvedValueOnce(page([olderOrder], null, previousCursor))
    .mockResolvedValueOnce(page([order], nextCursor));
  const fetch = mockApi("ADMIN", orders);
  const user = userEvent.setup();
  render(<AdminPage />);

  await screen.findByText("Anna Jensen");
  expect(screen.getByRole("button", { name: "Previous page" })).toBeDisabled();
  await user.click(screen.getByRole("button", { name: "Next page" }));
  expect(await screen.findByText("Older customer")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Next page" })).toBeDisabled();
  await user.click(screen.getByRole("button", { name: "Previous page" }));
  expect(await screen.findByText("Anna Jensen")).toBeInTheDocument();

  expect(fetch.mock.calls.map(([url]) => url).filter((url) => url.startsWith("/api/admin/orders"))).toEqual([
    "/api/admin/orders",
    `/api/admin/orders?after=${encodeURIComponent(nextCursor)}`,
    `/api/admin/orders?before=${encodeURIComponent(previousCursor)}`,
  ]);
});

it("checks the backend role before requesting orders", async () => {
  localStorage.setItem("role", "ADMIN");
  const fetch = mockApi("CUSTOMER");
  render(<AdminPage />);

  await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/customer"));
  expect(fetch.mock.calls.map(([url]) => url)).toEqual(["/api/auth/me"]);
});
