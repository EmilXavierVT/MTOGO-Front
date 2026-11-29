import { API_BASE } from "../../utils/api";

export async function getRestaurants() {
  const token = localStorage.getItem("token") || sessionStorage.getItem("token");
  if (!token) throw Object.assign(new Error("Please log in before loading restaurants."), { code: "SIGN_IN_REQUIRED", status: 401 });

  let response;
  try {
    response = await fetch(`${API_BASE}/restaurants`, {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    throw Object.assign(new Error("Could not connect to the server"), { code: "CONNECTION_FAILED" });
  }

  if (!response.ok) {
    const text = await response.text();
    let code;
    let message = text || "Could not load restaurants";
    try {
      const result = JSON.parse(text);
      code = result.code;
      message = result.error || result.message || "Could not load restaurants";
    } catch {
      // Keep plain-text errors returned by the server.
    }
    throw Object.assign(new Error(message), { code, status: response.status });
  }

  return response.json();
}

export async function getRestaurantMenus(restaurantId) {
  const token = localStorage.getItem("token") || sessionStorage.getItem("token");
  if (!token) throw Object.assign(new Error("Please log in before loading the restaurant menus."), { code: "SIGN_IN_REQUIRED", status: 401 });

  let response;
  try {
    response = await fetch(`${API_BASE}/restaurants/${restaurantId}/menus`, {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    throw Object.assign(new Error("Could not connect to the server"), { code: "CONNECTION_FAILED" });
  }

  if (!response.ok) {
    const text = await response.text();
    let code;
    let message = text || "Could not load restaurant menus";
    try {
      const result = JSON.parse(text);
      code = result.code;
      message = result.error || result.message || "Could not load restaurant menus";
    } catch {
      // Keep plain-text errors returned by the server.
    }
    throw Object.assign(new Error(message), { code, status: response.status });
  }

  return response.json();
}

