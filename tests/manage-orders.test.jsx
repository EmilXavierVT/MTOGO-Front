import { screen } from "@testing-library/react";
import { render } from "./test-utils";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ManageOrders from "../app/(pages)/restaurant-owner/components/ManageOrders";

const order = {
  id: "11111111-aaaa-bbbb-cccc-000000000001",
  status: "PENDING",
  total: 120,
  orderTime: "2026-11-30T12:30:00",
  customerName: "Ada Customer",
  customerPhone: "12345678",
  deliveryAddress: "Delivery Street 10",
  lines: [
    { productId: "burger", productName: "Burger", quantity: 2, unitPrice: 50, lineTotal: 100 },
    { productId: "salad", productName: "Salad", quantity: 1, unitPrice: 20, lineTotal: 20 },
  ],
};

function response(status, body) {
  return { ok: status >= 200 && status < 300, status,
    json: async () => body, text: async () => JSON.stringify(body) };
}

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.setItem("token", "owner-token");
});

describe("Manage orders", () => {
  it("loads the owner's orders with the token", async () => {
    global.fetch = vi.fn().mockResolvedValueOnce(response(200, [order]));
    render(<ManageOrders />);

    expect(await screen.findByRole("button", { name: /#11111111/ })).toBeInTheDocument();
    expect(global.fetch).toHaveBeenCalledWith("/api/owner/orders", {
      method: "GET", cache: "no-store", headers: { Authorization: "Bearer owner-token" },
    });
  });

  it("shows a message when there are no orders", async () => {
    global.fetch = vi.fn().mockResolvedValueOnce(response(200, []));
    render(<ManageOrders />);

    expect(await screen.findByText("Ingen ordrer endnu.")).toBeInTheDocument();
  });

  it("shows customer details, lines and total for the selected order", async () => {
    global.fetch = vi.fn().mockResolvedValueOnce(response(200, [order]));
    const user = userEvent.setup();
    render(<ManageOrders />);
    await user.click(await screen.findByRole("button", { name: /#11111111/ }));

    expect(screen.getByText("Ada Customer")).toBeInTheDocument();
    expect(screen.getByText("12345678")).toBeInTheDocument();
    expect(screen.getByText("Delivery Street 10")).toBeInTheDocument();
    expect(screen.getByText("2 x Burger")).toBeInTheDocument();
    expect(screen.getByText("I alt: 120.00 kr.")).toBeInTheDocument();
  });

  it("accepts a pending order and then offers the ready button", async () => {
    global.fetch = vi.fn()
      .mockResolvedValueOnce(response(200, [order]))
      .mockResolvedValueOnce(response(200, { id: order.id, status: "ACCEPTED" }))
      .mockResolvedValueOnce(response(200, [{ ...order, status: "ACCEPTED" }]));
    const user = userEvent.setup();
    render(<ManageOrders />);
    await user.click(await screen.findByRole("button", { name: /#11111111/ }));
    await user.click(screen.getByRole("button", { name: "Acceptér ordre" }));

    expect(await screen.findByRole("button", { name: "Meld klar til afhentning" })).toBeInTheDocument();
    expect(global.fetch).toHaveBeenCalledWith(`/api/owner/orders/${order.id}/accept`, {
      method: "POST", cache: "no-store", headers: { Authorization: "Bearer owner-token" },
    });
  });

  it("rejects a pending order", async () => {
    global.fetch = vi.fn()
      .mockResolvedValueOnce(response(200, [order]))
      .mockResolvedValueOnce(response(200, { id: order.id, status: "REJECTED" }))
      .mockResolvedValueOnce(response(200, [{ ...order, status: "REJECTED" }]));
    const user = userEvent.setup();
    render(<ManageOrders />);
    await user.click(await screen.findByRole("button", { name: /#11111111/ }));
    await user.click(screen.getByRole("button", { name: "Afvis ordre" }));

    expect(await screen.findAllByText("Afvist")).not.toHaveLength(0);
    expect(screen.queryByRole("button", { name: "Acceptér ordre" })).not.toBeInTheDocument();
  });

  it("shows an error when the orders cannot be loaded", async () => {
    global.fetch = vi.fn().mockResolvedValueOnce(response(500, { error: "Server down" }));
    render(<ManageOrders />);

    expect(await screen.findByText("Server down")).toBeInTheDocument();
  });

  it("shows an error when the server cannot be reached", async () => {
    global.fetch = vi.fn().mockRejectedValueOnce(new TypeError("Failed to fetch"));
    render(<ManageOrders />);

    expect(await screen.findByText("Could not connect to the server")).toBeInTheDocument();
  });
});