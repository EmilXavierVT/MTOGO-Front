import { render as renderComponent, screen, within, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, selectLanguage } from "./test-utils";
import { LanguageProvider, useLanguage } from "../app/i18n/LanguageProvider";
import { dictionaries } from "../app/i18n/dictionaries";
import LanguageSelector from "../app/components/NavigationLinkBar/LanguageSelector";
import CustomerPage from "../app/(pages)/customer/page";
import OrderConfirmation from "../app/(pages)/customer/components/OrderConfirmation";
import RestaurantOwnerPage from "../app/(pages)/restaurant-owner/page";
import MenuView from "../app/(pages)/customer/components/MenuView";

const originalCancel = dictionaries.en["common.cancel"];
const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => router, usePathname: () => "/customer", useParams: () => ({ orderId: "order-1" }),
}));

const restaurant = {
  id: "r1", name: "Testkøkkenet", nameEn: "Test Kitchen", address: "Testvej 1",
  descriptionDa: "Mad fra dit kvarter", descriptionEn: "Food from your neighbourhood", rating: 4,
};
const dish = {
  id: "d1", nameDa: "Suppe", nameEn: "Soup", descriptionDa: "Med tomat", descriptionEn: "With tomato",
  priceDkkInclVat: 49.5, available: true,
};
const menu = { id: "m1", name: "Frokost", nameEn: "Lunch", products: [dish,
  { ...dish, id: "d2", nameDa: "Kage", nameEn: "Cake", descriptionDa: "Med chokolade", descriptionEn: "With chocolate", available: false }] };
const order = {
  id: "order-1", status: "DELIVERED", restaurant, total: 99,
  customerName: "Ada", customerPhone: "12345678", deliveryAddress: "Testvej 2",
  lines: [{ productId: "d1", productName: "Gammel suppe", productNameEn: "Old soup",
    quantity: 2, unitPrice: 49.5, lineTotal: 99 }],
};
const response = (body, status = 200) => ({ ok: status >= 200 && status < 300, status,
  json: async () => body, text: async () => JSON.stringify(body) });

function mockApi({ role = "CUSTOMER", failure, feedback = false, restaurantData = restaurant } = {}) {
  const fetch = vi.fn(async (url, options = {}) => {
    if (url === "/api/auth/me") return response({ role });
    if (url === "/api/features") return response({ customerFeedback: feedback });
    if (url === "/api/restaurants") return response([restaurantData]);
    if (url === "/api/restaurants/r1/menus") return response([menu]);
    if (url.startsWith("/api/customer/addresses?")) return response([{ id: "address-1", label: "Testvej 2", selectable: true }]);
    if (url === "/api/customer/orders/order-1") return response(order);
    if (url === "/api/customer/orders/order-1/feedback") return response({}, 404);
    if (url === "/api/customer/orders") {
      if (options.method === "POST") {
        if (failure === "network") throw new TypeError("Offline");
        if (failure) return response(failure, 409);
        return response(order, 201);
      }
      return response([order]);
    }
    if (url === "/api/owner/restaurants") return response([restaurant]);
    if (url === "/api/owner/menus") return response([menu]);
    if (url.startsWith("/api/owner/") && ["PUT", "POST"].includes(options.method)) {
      return response({ id: "saved", ...JSON.parse(options.body) });
    }
    throw new Error(`Unexpected request: ${url}`);
  });
  vi.stubGlobal("fetch", fetch);
  return fetch;
}
const posts = (fetch) => fetch.mock.calls.filter(([, options]) => options?.method === "POST");

async function openCheckout(user, language = "en") {
  await user.click(await screen.findByRole("button", { name: new RegExp(language === "en" ? "Test Kitchen" : "Testkøkkenet") }));
  await user.click(await screen.findByRole("button", { name: language === "en" ? "Add Soup to the cart" : "Tilføj Suppe til kurven" }));
  await user.click(screen.getByRole("button", { name: language === "en" ? "Continue to checkout" : "Fortsæt til betaling" }));
}
async function fillDelivery(user, language = "en") {
  await user.type(screen.getByLabelText(language === "en" ? "Name" : "Navn"), "Ada");
  await user.type(screen.getByLabelText(language === "en" ? "Phone" : "Telefon"), "12345678");
  await user.type(screen.getByLabelText(language === "en" ? "Delivery address" : "Leveringsadresse"), "Testvej 2");
  await user.click(await screen.findByRole("button", { name: "Testvej 2" }));
}

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.setItem("token", "test-token");
});
afterEach(() => { dictionaries.en["common.cancel"] = originalCancel; vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe("1. Language foundation", () => {
  it("defaults to Danish, restores preferences safely, rejects unsupported languages and falls back with placeholders", async () => {
    function Probe() {
      const { t, setLanguage } = useLanguage();
      return <><p>{t("common.cancel")}</p><p>{t("validation.required", { field: "navn" })}</p>
        <button onClick={() => setLanguage("fr")}>Unsupported language</button></>;
    }
    const user = userEvent.setup();
    const mount = () => renderComponent(<LanguageProvider><LanguageSelector /><Probe /></LanguageProvider>);
    let view = mount();
    expect(screen.getByRole("combobox", { name: "Sprog" })).toHaveValue("da");
    expect(document.documentElement.lang).toBe("da");
    expect(screen.getByText("Udfyld navn.")).toBeInTheDocument();
    delete dictionaries.en["common.cancel"];
    await selectLanguage(user, "en");
    expect(document.documentElement.lang).toBe("en");
    expect(localStorage.getItem("language")).toBe("en");
    expect(screen.getByText("Annuller")).toBeInTheDocument();
    expect(screen.getByText("Enter navn.")).toBeInTheDocument();
    await user.click(screen.getByText("Unsupported language"));
    expect(screen.getByRole("combobox")).toHaveValue("en");
    expect(localStorage.getItem("language")).toBe("en");
    view.unmount();
    view = mount();
    expect(screen.getByRole("combobox")).toHaveValue("en");
    view.unmount();
    localStorage.setItem("language", "unsupported");
    view = mount();
    expect(screen.getByRole("combobox")).toHaveValue("da");
    view.unmount();
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("Storage blocked"); });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("Storage blocked"); });
    mount();
    expect(screen.getByRole("combobox")).toHaveValue("da");
    await selectLanguage(user, "en");
    expect(screen.getByRole("combobox")).toHaveValue("en");
  });
});

describe("2. Independent restaurant-content fallback", () => {
  it.each([
    ["en", "Soup", "With tomato", "Soup", "With tomato"],
    ["en", null, "With tomato", "Suppe", "With tomato"],
    ["en", "", "With tomato", "Suppe", "With tomato"],
    ["en", "   ", "With tomato", "Suppe", "With tomato"],
    ["en", "Soup", "   ", "Soup", "Med tomat"],
    ["da", "Soup", "With tomato", "Suppe", "Med tomat"],
  ])("renders %s content with name %j and description %j", async (language, nameEn, descriptionEn, name, description) => {
    const view = render(<MenuView menu={{ ...menu, nameEn, products: [{ ...dish, nameEn, descriptionEn }] }} onAddToCart={vi.fn()} />, { language });
    expect(screen.getByRole("button")).toHaveAccessibleName(language === "en" ? `Add ${name} to the cart` : `Tilføj ${name} til kurven`);
    expect(screen.getByText(description)).toBeInTheDocument();
    expect(screen.getByRole("heading")).toHaveTextContent(language === "en" && nameEn?.trim() ? nameEn : "Frokost");
    view.unmount();
    mockApi({ restaurantData: { ...restaurant, nameEn, descriptionEn } });
    render(<CustomerPage />, { language });
    const restaurantName = language === "en" && nameEn?.trim() ? nameEn : "Testkøkkenet";
    const card = await screen.findByRole("button", { name: new RegExp(restaurantName) });
    expect(within(card).getByText(restaurantName)).toBeInTheDocument();
    expect(within(card).getByText(language === "en" && descriptionEn?.trim() ? descriptionEn : "Mad fra dit kvarter")).toBeInTheDocument();
    expect(within(card).getByText("Testvej 1")).toBeInTheDocument();
  });
});

describe("3. Complete customer journey in either language", () => {
  it.each(["da", "en"])("browses, orders and confirms with the same DKK values in %s", async (language) => {
    const fetch = mockApi();
    const user = userEvent.setup();
    const view = render(<CustomerPage />, { language });
    const navigation = await screen.findByRole("navigation");
    expect(navigation.compareDocumentPosition(screen.getByRole("main")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const globe = within(navigation).getByRole("combobox", { name: language === "en" ? "Language" : "Sprog" });
    expect(globe.closest("label").nextElementSibling).toBe(within(navigation).getByRole("button", { name: language === "en" ? "Log out" : "Log ud" }));
    await user.click(await screen.findByRole("button", { name: new RegExp(language === "en" ? "Test Kitchen" : "Testkøkkenet") }));
    expect(await screen.findByText(language === "en" ? "With tomato" : "Med tomat")).toBeInTheDocument();
    expect(screen.getByText(language === "en" ? "Sold out" : "Udsolgt")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Add Cake|Tilføj Kage/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: language === "en" ? "Add Soup to the cart" : "Tilføj Suppe til kurven" }));
    await user.click(screen.getByRole("button", { name: language === "en" ? "Add one Soup" : "Tilføj én Suppe" }));
    await user.click(screen.getByRole("button", { name: language === "en" ? "Continue to checkout" : "Fortsæt til betaling" }));
    await fillDelivery(user, language);
    const pay = screen.getByRole("button", { name: language === "en" ? /^Pay / : /^Betal / });
    expect(pay).toHaveTextContent("99,00");
    expect(pay).toHaveTextContent("kr.");
    await user.click(pay);
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/customer/orders/order-1"));
    expect(JSON.parse(posts(fetch)[0][1].body)).toEqual({ restaurantId: "r1", products: [{ productId: "d1", quantity: 2 }],
      name: "Ada", phone: "12345678", addressId: "address-1", acceptedTotal: 99, simulatedPaymentResult: "APPROVED" });
    view.unmount();
    render(<OrderConfirmation />, { language });
    expect(await screen.findByText(language === "en" ? "Old soup" : "Gammel suppe")).toBeInTheDocument();
    expect(screen.getByText("Testvej 2")).toBeInTheDocument();
    expect(screen.getByText(/2 × 49,50/)).toBeInTheDocument();
    expect(posts(fetch)).toHaveLength(1);
  });
});

describe("4. Live language switching preserves state", () => {
  it("updates basket and checkout labels without losing inputs, prices or refetching menus", async () => {
    const fetch = mockApi();
    const user = userEvent.setup();
    render(<CustomerPage />, { language: "da" });
    await openCheckout(user, "da");
    await fillDelivery(user, "da");
    const calls = fetch.mock.calls.length;
    await selectLanguage(user, "en");
    expect(screen.getByText("Soup")).toBeInTheDocument();
    expect(screen.getByLabelText("Name")).toHaveValue("Ada");
    expect(screen.getByLabelText("Phone")).toHaveValue("12345678");
    expect(screen.getByLabelText("Delivery address")).toHaveValue("Testvej 2");
    expect(screen.getByRole("button", { name: /^Pay / })).toHaveTextContent("49,50");
    expect(fetch).toHaveBeenCalledTimes(calls);
    await user.click(screen.getByRole("button", { name: "Back to menu" }));
    expect(within(screen.getByRole("complementary", { name: "Cart" })).getByText("Soup")).toBeInTheDocument();
    await selectLanguage(user, "da");
    expect(screen.getByRole("button", { name: "Fjern én Suppe" })).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledTimes(calls);
  });
});

describe("5. Translated failures and saved order history", () => {
  it.each([
    [{ code: "PRICE_CHANGED", products: [{ productId: "d1", unitPrice: 60 }] }, "Priserne er ændret", "Prices changed"],
    [{ code: "PRODUCT_UNAVAILABLE", productId: "d1" }, "Suppe kan ikke længere bestilles", "Soup is no longer available"],
    [{ code: "UNRECOGNIZED", error: "Raw backend sentence" }, "Der opstod en fejl", "Something went wrong"],
    ["network", "Kunne ikke oprette forbindelse", "Could not connect"],
  ])("renders failure %j in the selected language and retains delivery data", async (failure, danish, english) => {
    const fetch = mockApi({ failure });
    const user = userEvent.setup();
    render(<CustomerPage />, { language: "da" });
    await openCheckout(user, "da");
    await fillDelivery(user, "da");
    await user.click(screen.getByRole("button", { name: /^Betal / }));
    expect(await screen.findByRole("alert")).toHaveTextContent(danish);
    await selectLanguage(user, "en");
    expect(screen.getByRole("alert")).toHaveTextContent(english);
    expect(screen.getByRole("alert")).not.toHaveTextContent("Raw backend sentence");
    expect(screen.getByLabelText("Name")).toHaveValue("Ada");
    expect(posts(fetch)).toHaveLength(1);
    if (failure.code === "PRICE_CHANGED") {
      expect(screen.getByRole("button", { name: /^Pay / })).toBeDisabled();
      expect(screen.getByRole("button", { name: /^Pay / })).toHaveTextContent("60,00");
      await user.click(screen.getByRole("checkbox"));
      expect(screen.getByRole("button", { name: /^Pay / })).toBeEnabled();
    }
    if (failure.code === "PRODUCT_UNAVAILABLE") {
      expect(screen.getByRole("button", { name: /^Pay / })).toBeDisabled();
      await user.click(screen.getByRole("button", { name: "Remove Soup from the cart" }));
      expect(screen.queryByText("Soup")).not.toBeInTheDocument();
    }
  });

  it("links delivered history and switches saved snapshots without looking up today's menu", async () => {
    const fetch = mockApi({ feedback: true });
    const user = userEvent.setup();
    const view = render(<CustomerPage />, { language: "da" });
    const history = await screen.findByRole("region", { name: "Leverede ordrer" });
    expect(await within(history).findByRole("link", { name: "Se bedømmelse" })).toHaveAttribute("href", "/customer/orders/order-1");
    view.unmount();
    render(<OrderConfirmation />, { language: "da" });
    expect(await screen.findByText("Gammel suppe")).toBeInTheDocument();
    const reads = fetch.mock.calls.filter(([url]) => url === "/api/customer/orders/order-1").length;
    await selectLanguage(user, "en");
    expect(screen.getByText("Old soup")).toBeInTheDocument();
    expect(screen.getByText("Delivered")).toBeInTheDocument();
    expect(screen.getByText(/2 × 49,50/)).toBeInTheDocument();
    expect(fetch.mock.calls.filter(([url]) => url === "/api/customer/orders/order-1")).toHaveLength(reads);
    expect(fetch.mock.calls.some(([url]) => url.includes("/menus"))).toBe(false);
    expect(posts(fetch)).toHaveLength(0);
  });
});

describe("6. Owner editing and sidebar structure", () => {
  it("keeps editors in place, retains inputs across languages and submits both content languages", async () => {
    const fetch = mockApi({ role: "RESTAURANT_OWNER" });
    const user = userEvent.setup();
    render(<RestaurantOwnerPage />, { language: "da" });
    await user.click(await screen.findByRole("button", { name: /Suppe/ }));
    const editor = screen.getByRole("region", { name: "Redigér ret" });
    const list = screen.getByRole("region", { name: "Retter" });
    expect(list.parentElement).toBe(editor.parentElement.parentElement);
    const sidebar = screen.getByRole("complementary");
    expect(within(sidebar).getByText("Redigér menutitel", { selector: "summary" })).toBeInTheDocument();
    expect(sidebar.contains(editor)).toBe(false);
    await user.clear(within(editor).getByLabelText("Rettens navn (dansk)"));
    await user.type(within(editor).getByLabelText("Rettens navn (dansk)"), "Ny suppe");
    await selectLanguage(user, "en");
    expect(within(editor).getByLabelText("Dish name (Danish)")).toHaveValue("Ny suppe");
    expect(within(editor).getByLabelText("Dish name (English, optional)")).toHaveValue("Soup");
    await user.click(within(editor).getByRole("button", { name: "Save changes" }));
    await screen.findByText("Changes saved.");
    const dishWrite = fetch.mock.calls.find(([url, options]) => url.endsWith("/products/d1") && options.method === "PUT");
    expect(JSON.parse(dishWrite[1].body)).toMatchObject({ nameDa: "Ny suppe", nameEn: "Soup", descriptionDa: "Med tomat", descriptionEn: "With tomato", priceDkkInclVat: 49.5, available: true });
    await user.click(within(sidebar).getByText("Edit menu title", { selector: "summary" }));
    const titleInput = within(sidebar).getByLabelText("Menu title (English, optional)");
    await user.clear(titleInput);
    await user.type(titleInput, "Evening menu");
    await user.click(within(titleInput.closest("form")).getByRole("button", { name: "Save changes" }));
    await waitFor(() => expect(fetch.mock.calls.some(([url, options]) => url === "/api/owner/menus/m1" && options.method === "PUT")).toBe(true));
    const titleWrite = fetch.mock.calls.find(([url, options]) => url === "/api/owner/menus/m1" && options.method === "PUT");
    expect(JSON.parse(titleWrite[1].body)).toEqual({ name: "Frokost", nameEn: "Evening menu" });
    await user.click(within(sidebar).getByText("Test Kitchen"));
    const nameInput = within(sidebar).getByLabelText("Restaurant name (English, optional)");
    await user.clear(nameInput);
    await user.type(nameInput, "New Kitchen");
    await user.click(within(nameInput.closest("form")).getByRole("button", { name: "Save changes" }));
    await waitFor(() => expect(fetch.mock.calls.some(([url, options]) => url === "/api/owner/restaurants/r1" && options.method === "PUT")).toBe(true));
    const restaurantWrite = fetch.mock.calls.find(([url, options]) => url === "/api/owner/restaurants/r1" && options.method === "PUT");
    expect(JSON.parse(restaurantWrite[1].body)).toEqual({ name: "Testkøkkenet", nameEn: "New Kitchen", descriptionDa: "Mad fra dit kvarter", descriptionEn: "Food from your neighbourhood" });
    await user.click(screen.getByRole("button", { name: "Create new dish" }));
    const dialog = screen.getByRole("dialog");
    await user.type(within(dialog).getByLabelText("Dish name (Danish)"), "Brød");
    await selectLanguage(user, "da");
    expect(within(dialog).getByLabelText("Rettens navn (dansk)")).toHaveValue("Brød");
    await user.click(within(dialog).getByRole("button", { name: "Gem ret" }));
    expect(within(dialog).getByRole("alert")).toHaveTextContent("Udfyld Beskrivelse (dansk).");
    await user.type(within(dialog).getByLabelText("Beskrivelse (dansk)"), "Friskbagt");
    await user.type(within(dialog).getByLabelText("Rettens navn (engelsk, valgfrit)"), "Bread");
    await user.type(within(dialog).getByLabelText("Beskrivelse (engelsk, valgfrit)"), "Freshly baked");
    await user.type(within(dialog).getByLabelText("Pris (DKK, inklusive moms)"), "25");
    await user.click(within(dialog).getByRole("button", { name: "Gem ret" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(JSON.parse(posts(fetch)[0][1].body)).toEqual({ nameDa: "Brød", nameEn: "Bread", descriptionDa: "Friskbagt", descriptionEn: "Freshly baked", priceDkkInclVat: 25, available: true });
  });
});
