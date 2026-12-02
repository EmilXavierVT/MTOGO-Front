import { useState } from "react";
import { act, screen, waitFor, within } from "@testing-library/react";
import { render } from "./test-utils";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Checkout from "../app/(pages)/customer/components/Checkout";
import DisplayRestaurant from "../app/(pages)/customer/components/DisplayRestaurant";
import OrderPage from "../app/(pages)/customer/orders/[orderId]/page";

const { router, onComplete } = vi.hoisted(() => ({
  router: { push: vi.fn(), replace: vi.fn() }, onComplete: vi.fn(),
}));
vi.mock("next/navigation", () => ({ useRouter: () => router, useParams: () => ({ orderId: "order-1" }),
  usePathname: () => "/customer/orders/order-1" }));
vi.mock("next/link", () => ({ default: ({ href, children, ...props }) => <a href={href} {...props}>{children}</a> }));

const deliveryAddress = { id: "197b47fd-050a-40cb-85a9-11418e009374",
  label: "Nr. Bjertvej 87A, Nr Bjert, 6000 Kolding", selectable: true };
const longAddressLabel = "Dronning Margrethes Vej 120, 12. 1234, Sønderup Nord, 9999 Langt Postdistriktsnavn";
let orderFetch;
let addressFetch;
const restaurant = { id: "r1", address: "Valby Langgade 1" };
const cart = [
  { restaurantId: "r1", dish: { id: "burger", nameDa: "Burger", priceDkkInclVat: 50 }, quantity: 2 },
  { restaurantId: "r1", dish: { id: "salad", nameDa: "Salad", priceDkkInclVat: 20 }, quantity: 1 },
];
const savedOrder = {
  id: "order-1", status: "PENDING", total: 120,
  restaurant: { ...restaurant, name: "Valby Kitchen" },
  customerName: "Ada Customer", customerPhone: "12345678", deliveryAddress: deliveryAddress.label,
  lines: cart.map((item) => ({ productId: item.dish.id, productName: item.dish.nameDa,
    quantity: item.quantity, unitPrice: item.dish.priceDkkInclVat,
    lineTotal: item.quantity * item.dish.priceDkkInclVat })),
};
function response(status, body) {
  return { ok: status >= 200 && status < 300, status,
    json: async () => body, text: async () => JSON.stringify(body) };
}
function Harness({ initialCart = cart }) {
  const [items, setItems] = useState(initialCart);
  return <Checkout cart={items} restaurant={restaurant} onCartChange={setItems}
    onBack={vi.fn()} onComplete={onComplete} />;
}
async function fillDetails(user, { language = "en", query = "Nr. Bjertvej 87A 6000", label = deliveryAddress.label } = {}) {
  await user.type(screen.getByLabelText(language === "da" ? "Navn" : "Name"), "Ada Customer");
  await user.type(screen.getByLabelText(language === "da" ? "Telefon" : "Phone"), "12345678");
  await user.type(addressField(language), query);
  await user.click(await screen.findByRole("button", { name: label }));
}
const payButton = () => screen.getByRole("button", { name: /^(Pay|Betal) / });
const addressField = (language = "en") => screen.getByLabelText(language === "da" ? "Leveringsadresse" : "Delivery address");

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.setItem("token", "customer-token");
  addressFetch = vi.fn().mockResolvedValue(response(200, [deliveryAddress]));
  global.fetch = (url, options) => url.startsWith("/api/customer/addresses?")
    ? addressFetch(url, options) : orderFetch(url, options);
});

describe("Customer checkout", () => {
  it.each(["da", "en"])("explains an oversized search after editing a long selection in %s", async (language) => {
    addressFetch.mockResolvedValueOnce(response(200, [{ ...deliveryAddress, label: longAddressLabel }]))
      .mockResolvedValue(response(200, [deliveryAddress]));
    orderFetch = vi.fn();
    const user = userEvent.setup();
    render(<Harness />, { language });
    await fillDetails(user, { language, label: longAddressLabel });
    await user.type(addressField(language), "X");
    expect(await screen.findByText(language === "da"
      ? /Søgeteksten må højst være 73 tegn/ : /Use at most 73 characters/)).toBeInTheDocument();
    expect(payButton()).toBeDisabled();
    await new Promise(resolve => setTimeout(resolve, 300));
    expect(addressFetch).toHaveBeenCalledOnce();
    await user.clear(addressField(language));
    await user.type(addressField(language), "Nr. Bjertvej");
    await user.click(await screen.findByRole("button", { name: deliveryAddress.label }));
    expect(payButton()).toBeEnabled();
    expect(orderFetch).not.toHaveBeenCalled();
  });

  it.each(["da", "en"])("recovers from backend rejection of an oversized canonical selection in %s", async (language) => {
    addressFetch.mockResolvedValueOnce(response(200, [{ ...deliveryAddress, label: longAddressLabel }]))
      .mockResolvedValue(response(200, [deliveryAddress]));
    orderFetch = vi.fn().mockResolvedValueOnce(response(400, { code: "ADDRESS_INVALID" }))
      .mockResolvedValue(response(201, savedOrder));
    const user = userEvent.setup();
    render(<Harness />, { language });
    await fillDetails(user, { language, label: longAddressLabel });
    await user.click(payButton());
    expect(await screen.findByText(language === "da"
      ? /Søgeteksten må højst være 73 tegn/ : /Use at most 73 characters/)).toBeInTheDocument();
    expect(payButton()).toBeDisabled();
    await new Promise(resolve => setTimeout(resolve, 300));
    expect(addressFetch).toHaveBeenCalledOnce();
    expect(screen.getByText("Burger")).toBeInTheDocument();
    expect(screen.getByLabelText(language === "da" ? "Navn" : "Name")).toHaveValue("Ada Customer");
    await user.clear(addressField(language));
    await user.type(addressField(language), "Nr. Bjertvej");
    await user.click(await screen.findByRole("button", { name: deliveryAddress.label }));
    await user.click(payButton());
    expect(onComplete).toHaveBeenCalledOnce();
  });

  it("can submit a canonical address longer than the registry search limit", async () => {
    const label = longAddressLabel;
    addressFetch.mockResolvedValue(response(200, [{ ...deliveryAddress, label }]));
    orderFetch = vi.fn().mockResolvedValue(response(201, { ...savedOrder, deliveryAddress: label }));
    const user = userEvent.setup();
    render(<Harness />);
    await user.type(screen.getByLabelText("Name"), "Ada Customer");
    await user.type(screen.getByLabelText("Phone"), "12345678");
    await user.type(addressField(), "Dronning Margrethes Vej");
    await user.click(await screen.findByRole("button", { name: label }));
    await user.click(payButton());
    expect(onComplete).toHaveBeenCalledOnce();
  });

  it.each(["", "Made Up Street 99999"])("blocks empty or unverified address text: %s", async (text) => {
    orderFetch = vi.fn();
    addressFetch.mockResolvedValue(response(200, []));
    const user = userEvent.setup();
    render(<Harness />);
    if (text) await user.type(addressField(), text);
    expect(payButton()).toBeDisabled();
    if (text) await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("No addresses found"));
    await user.click(payButton());
    expect(orderFetch).not.toHaveBeenCalled();
  });

  it("requires a fresh selection after editing a selected address", async () => {
    orderFetch = vi.fn().mockResolvedValue(response(201, savedOrder));
    const user = userEvent.setup();
    render(<Harness />);
    await fillDetails(user);
    expect(payButton()).toBeEnabled();
    await user.type(addressField(), "X");
    expect(payButton()).toBeDisabled();
    await user.click(payButton());
    expect(orderFetch).not.toHaveBeenCalled();
    await user.click(await screen.findByRole("button", { name: deliveryAddress.label }));
    await user.click(payButton());
    expect(JSON.parse(orderFetch.mock.calls[0][1].body).addressId).toBe(deliveryAddress.id);
    expect(onComplete).toHaveBeenCalledOnce();
  });

  it("uses street suggestions to refine the search without accepting them as delivery addresses", async () => {
    orderFetch = vi.fn();
    addressFetch.mockResolvedValueOnce(response(200,
      [{ id: "street-id", label: "Sortemosevej 3450 Allerød", selectable: false }]))
      .mockResolvedValue(response(200, [deliveryAddress]));
    const user = userEvent.setup();
    render(<Harness />);
    await user.type(addressField(), "Sortemosevej");
    await user.click(await screen.findByRole("button", { name: /Sortemosevej 3450 Allerød/ }));
    expect(payButton()).toBeDisabled();
    expect(addressField()).toHaveValue("Sortemosevej 3450 Allerød");
    await user.click(await screen.findByRole("button", { name: deliveryAddress.label }));
    expect(payButton()).toBeEnabled();
    expect(orderFetch).not.toHaveBeenCalled();
  });

  it("ignores a stale lookup after a newer address has been selected", async () => {
    let finishOld;
    addressFetch.mockImplementationOnce(() => new Promise(resolve => { finishOld = resolve; }))
      .mockResolvedValue(response(200, [deliveryAddress]));
    const user = userEvent.setup();
    render(<Harness />);
    await user.type(addressField(), "Old street");
    await waitFor(() => expect(addressFetch).toHaveBeenCalledOnce());
    await user.clear(addressField());
    await user.type(addressField(), "Nr. Bjertvej");
    await user.click(await screen.findByRole("button", { name: deliveryAddress.label }));
    await act(async () => finishOld(response(200, [{ id: "old", label: "Old Street 1", selectable: true }])));
    expect(addressField()).toHaveValue(deliveryAddress.label);
    expect(payButton()).toBeEnabled();
    expect(screen.queryByRole("button", { name: "Old Street 1" })).not.toBeInTheDocument();
  });

  it.each(["da", "en"])("explains no results and registry outages and supports retry in %s", async (language) => {
    addressFetch.mockResolvedValueOnce(response(200, []))
      .mockResolvedValueOnce(response(503, { code: "ADDRESS_LOOKUP_UNAVAILABLE" }))
      .mockResolvedValue(response(200, [deliveryAddress]));
    const user = userEvent.setup();
    render(<Harness />, { language });
    await user.type(addressField(language), "Invented Street 99999");
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(
      language === "da" ? "Ingen adresser fundet" : "No addresses found"));
    await user.clear(addressField(language));
    await user.type(addressField(language), "Nr. Bjertvej");
    expect(await screen.findByRole("alert")).toHaveTextContent(language === "da"
      ? "Adresseregistret er midlertidigt utilgængeligt" : "The address registry is temporarily unavailable");
    expect(payButton()).toBeDisabled();
    await user.click(screen.getByRole("button", { name: language === "da" ? "Prøv adresseopslaget igen" : "Retry address search" }));
    await user.click(await screen.findByRole("button", { name: deliveryAddress.label }));
    expect(payButton()).toBeEnabled();
  });

  it.each(["da", "en"])("preserves the cart and contact details after backend address rejection in %s", async (language) => {
    orderFetch = vi.fn().mockResolvedValueOnce(response(400, { code: "ADDRESS_INVALID" }))
      .mockResolvedValue(response(201, savedOrder));
    const user = userEvent.setup();
    render(<Harness />, { language });
    await fillDetails(user, { language });
    await user.click(payButton());
    expect(await screen.findByRole("alert")).toHaveTextContent(language === "da"
      ? "Vælg en gyldig, konkret leveringsadresse" : "Choose a valid, complete delivery address");
    expect(payButton()).toBeDisabled();
    expect(screen.getByText("Burger")).toBeInTheDocument();
    expect(screen.getByLabelText(language === "da" ? "Navn" : "Name")).toHaveValue("Ada Customer");
    expect(screen.getByLabelText(language === "da" ? "Telefon" : "Phone")).toHaveValue("12345678");
    expect(addressField(language)).toHaveValue(deliveryAddress.label);
    expect(onComplete).not.toHaveBeenCalled();
    await user.click(await screen.findByRole("button", { name: deliveryAddress.label }));
    await user.click(payButton());
    expect(onComplete).toHaveBeenCalledOnce();
  });

  it.each(["da", "en"])("keeps the selection and allows checkout retry after a backend registry outage in %s", async (language) => {
    orderFetch = vi.fn().mockResolvedValueOnce(response(503, { code: "ADDRESS_LOOKUP_UNAVAILABLE" }))
      .mockResolvedValue(response(201, savedOrder));
    const user = userEvent.setup();
    render(<Harness />, { language });
    await fillDetails(user, { language });
    await user.click(payButton());
    expect(await screen.findByRole("alert")).toHaveTextContent(language === "da"
      ? "Adresseregistret er midlertidigt utilgængeligt" : "The address registry is temporarily unavailable");
    expect(payButton()).toBeEnabled();
    expect(screen.getByText("Burger")).toBeInTheDocument();
    await user.click(payButton());
    expect(onComplete).toHaveBeenCalledOnce();
  });

  it("blocks checkout when only a street name has been entered", async () => {
    orderFetch = vi.fn();
    const user = userEvent.setup();
    render(<Harness />);
    await user.type(screen.getByLabelText("Name"), "Ada Customer");
    await user.type(screen.getByLabelText("Phone"), "12345678");
    await user.type(screen.getByLabelText("Delivery address"), "Sortemosevej");
    expect(payButton()).toBeDisabled();
    await user.click(payButton());
    expect(onComplete).not.toHaveBeenCalled();
  });

  it("opens checkout for the cart's restaurant even after browsing another restaurant, and clears a completed cart", async () => {
    orderFetch = vi.fn((url) => {
      if (url === "/api/restaurants") return Promise.resolve(response(200, [restaurant, { id: "r2", address: "Other restaurant" }]));
      if (url.endsWith("/r1/menus")) return Promise.resolve(response(200, [{ id: "menu", name: "Lunch",
        products: [{ ...cart[0].dish, available: true }] }]));
      if (url.endsWith("/r2/menus")) return Promise.resolve(response(200, []));
      return Promise.resolve(response(201, savedOrder));
    });
    const user = userEvent.setup();
    render(<DisplayRestaurant />);
    await user.click(await screen.findByRole("button", { name: /Valby Langgade 1/ }));
    await user.click(await screen.findByRole("button", { name: "Add Burger to the cart" }));
    await user.click(screen.getByRole("button", { name: /Other restaurant/ }));
    await user.click(screen.getByRole("button", { name: "Continue to checkout" }));
    const checkout = screen.getByRole("region", { name: "Checkout" });
    expect(within(checkout).getByText("Valby Langgade 1")).toBeInTheDocument();
    expect(within(checkout).queryByText("Other restaurant")).not.toBeInTheDocument();
    await fillDetails(user);
    await user.click(payButton());
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/customer/orders/order-1"));
    expect(screen.getByText("Your cart is empty.")).toBeInTheDocument();
  });

  it("shows the VAT-inclusive total and sends contact details, quantities, accepted total and simulation result", async () => {
    orderFetch = vi.fn().mockResolvedValue(response(201, savedOrder));
    const user = userEvent.setup();
    render(<Harness />);
    expect(screen.getByText("Total incl. VAT")).toBeInTheDocument();
    expect(payButton()).toHaveTextContent("120,00");
    await user.click(payButton());
    expect(orderFetch).not.toHaveBeenCalled();
    await fillDetails(user);
    await user.click(payButton());

    expect(orderFetch).toHaveBeenCalledWith("/api/customer/orders", {
      method: "POST", cache: "no-store",
      headers: { Authorization: "Bearer customer-token", "Content-Type": "application/json" },
      body: JSON.stringify({ restaurantId: "r1", products: [{ productId: "burger", quantity: 2 },
        { productId: "salad", quantity: 1 }], name: "Ada Customer", phone: "12345678",
      addressId: deliveryAddress.id, acceptedTotal: 120, simulatedPaymentResult: "APPROVED" }),
    });
    expect(onComplete).toHaveBeenCalledOnce();
  });

  it("requires a fresh explicit acceptance for every changed price and never retries automatically", async () => {
    const quote = (unitPrice) => response(409, { code: "PRICE_CHANGED", error: "Total changed",
      updatedTotal: unitPrice * 2 + 20,
      products: [{ productId: "burger", productName: "Burger", unitPrice },
        { productId: "salad", productName: "Salad", unitPrice: 20 }] });
    orderFetch = vi.fn().mockResolvedValueOnce(quote(60)).mockResolvedValueOnce(quote(70))
      .mockResolvedValueOnce(response(201, savedOrder));
    const user = userEvent.setup();
    render(<Harness />);
    await fillDetails(user);
    await user.click(payButton());
    expect(await screen.findByRole("alert")).toHaveTextContent("Prices changed");
    expect(screen.getByText(/2 × 60,00/)).toBeInTheDocument();
    expect(payButton()).toHaveTextContent("140,00");
    expect(payButton()).toBeDisabled();
    expect(screen.getByRole("checkbox")).not.toBeChecked();
    expect(orderFetch).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole("checkbox"));
    await user.click(payButton());
    expect(payButton()).toHaveTextContent("160,00");
    expect(payButton()).toBeDisabled();
    expect(screen.getByRole("checkbox")).not.toBeChecked();
    expect(orderFetch).toHaveBeenCalledTimes(2);
    await user.click(screen.getByRole("checkbox"));
    await user.click(payButton());
    expect(orderFetch.mock.calls.map(([, options]) => JSON.parse(options.body).acceptedTotal)).toEqual([120, 140, 160]);
    expect(screen.getByLabelText("Name")).toHaveValue("Ada Customer");
    expect(onComplete).toHaveBeenCalledOnce();
  });

  it.each([409, 404])("identifies an unavailable or removed dish (%s) and lets the customer remove it", async (status) => {
    orderFetch = vi.fn().mockResolvedValueOnce(response(status, {
      code: "PRODUCT_UNAVAILABLE", error: "Unavailable", productId: "burger",
    })).mockResolvedValueOnce(response(201, savedOrder));
    const user = userEvent.setup();
    render(<Harness />);
    await fillDetails(user);
    await user.click(payButton());
    expect(await screen.findByRole("alert")).toHaveTextContent("Burger is no longer available");
    expect(payButton()).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Remove Burger from the cart" }));
    expect(payButton()).toHaveTextContent("20,00");
    expect(payButton()).toBeEnabled();
    await user.click(payButton());
    expect(JSON.parse(orderFetch.mock.calls[1][1].body).products).toEqual([{ productId: "salad", quantity: 1 }]);
    expect(onComplete).toHaveBeenCalledOnce();
  });

  it("keeps the cart and delivery details when the payment simulation is declined", async () => {
    orderFetch = vi.fn().mockResolvedValue(response(402, { error: "Simulated payment declined" }));
    const user = userEvent.setup();
    render(<Harness />);
    await fillDetails(user);
    await user.selectOptions(screen.getByLabelText("Payment simulation"), "DECLINED");
    await user.click(payButton());
    expect(await screen.findByRole("alert")).toHaveTextContent("No order was created");
    expect(screen.getByLabelText("Delivery address")).toHaveValue(deliveryAddress.label);
    expect(screen.getByText("Burger")).toBeInTheDocument();
    expect(payButton()).toBeEnabled();
    expect(JSON.parse(orderFetch.mock.calls[0][1].body).simulatedPaymentResult).toBe("DECLINED");
    expect(onComplete).not.toHaveBeenCalled();
    expect(router.push).not.toHaveBeenCalled();
  });

  it("prevents duplicate submissions while payment is pending", async () => {
    let finish;
    orderFetch = vi.fn().mockReturnValue(new Promise((resolve) => { finish = resolve; }));
    const user = userEvent.setup();
    render(<Harness />);
    await fillDetails(user);
    await user.dblClick(payButton());
    expect(orderFetch).toHaveBeenCalledOnce();
    expect(screen.getByRole("button", { name: "Placing order..." })).toBeDisabled();
    expect(screen.getByLabelText("Name")).toBeDisabled();
    await act(async () => finish(response(201, savedOrder)));
    expect(onComplete).toHaveBeenCalledOnce();
    expect(router.push).toHaveBeenCalledOnce();
  });

  it("preserves input on a connection failure and allows a deliberate retry", async () => {
    orderFetch = vi.fn().mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockResolvedValueOnce(response(201, savedOrder));
    const user = userEvent.setup();
    render(<Harness />);
    await fillDetails(user);
    await user.click(payButton());
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not connect");
    expect(screen.getByLabelText("Phone")).toHaveValue("12345678");
    expect(onComplete).not.toHaveBeenCalled();
    await user.click(payButton());
    expect(onComplete).toHaveBeenCalledOnce();
  });

  it("adds prices in whole øre before sending the accepted total", async () => {
    orderFetch = vi.fn().mockResolvedValue(response(201, savedOrder));
    const user = userEvent.setup();
    render(<Harness initialCart={cart.map((item, index) => ({ ...item, quantity: 1,
      dish: { ...item.dish, priceDkkInclVat: index === 0 ? 0.1 : 0.2 } }))} />);
    await fillDetails(user);
    await user.click(payButton());
    expect(JSON.parse(orderFetch.mock.calls[0][1].body).acceptedTotal).toBe(0.3);
  });
});

describe("Saved order confirmation", () => {
  it("reloads the saved order with restaurant, status, contact details and snapshots through GET only", async () => {
    orderFetch = vi.fn((url) => Promise.resolve(response(200,
      url === "/api/auth/me" ? { role: "CUSTOMER" } : savedOrder)));
    const first = render(<OrderPage />);
    expect(await screen.findByRole("heading", { name: "Valby Kitchen" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Awaiting restaurant");
    expect(screen.getByText(deliveryAddress.label)).toBeInTheDocument();
    expect(screen.getByText(/2 × 50,00/)).toBeInTheDocument();
    first.unmount();
    render(<OrderPage />);
    expect(await screen.findByRole("heading", { name: "Valby Kitchen" })).toBeInTheDocument();
    expect(screen.getByText("Ada Customer")).toBeInTheDocument();
    expect(orderFetch.mock.calls.filter(([url]) => url === "/api/customer/orders/order-1")).toHaveLength(2);
    expect(orderFetch.mock.calls.every(([url, options]) => url === "/api/auth/me" || options.method === "GET")).toBe(true);
    expect(orderFetch).toHaveBeenCalledWith("/api/customer/orders/order-1", {
      method: "GET", cache: "no-store", headers: { Authorization: "Bearer customer-token" },
    });
  });

  it("does not load orders for a non-customer account", async () => {
    orderFetch = vi.fn().mockResolvedValue(response(200, { role: "COURIER" }));
    render(<OrderPage />);
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/courier"));
    expect(orderFetch).toHaveBeenCalledOnce();
    expect(screen.queryByRole("region", { name: "Saved order" })).not.toBeInTheDocument();
  });

  it("shows an account-specific message for an inaccessible order", async () => {
    orderFetch = vi.fn().mockResolvedValueOnce(response(200, { role: "CUSTOMER" }))
      .mockResolvedValueOnce(response(404, { error: "Order not found" }));
    render(<OrderPage />);
    expect(await screen.findByRole("alert")).toHaveTextContent("could not be found for your account");
    expect(screen.queryByText("Ada Customer")).not.toBeInTheDocument();
  });
});
