import { API_BASE } from "../../utils/api";

export async function getMenus() {
  const token = localStorage.getItem("token") || sessionStorage.getItem("token");
  if (!token) throw Object.assign(new Error("Please log in before loading menus."), { code: "SIGN_IN_REQUIRED", status: 401 });

  let response;
  try {
    response = await fetch(`${API_BASE}/owner/menus`, {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    throw Object.assign(new Error("Could not connect to the server"), { code: "CONNECTION_FAILED" });
  }

  if (!response.ok) {
    const text = await response.text();
    let code;
    let message = text || "Could not load menus";
    try {
      const result = JSON.parse(text);
      code = result.code;
      message = result.error || result.message || "Could not load menus";
    } catch {
      // Keep plain-text errors returned by the server.
    }
    throw Object.assign(new Error(message), { code, status: response.status });
  }

  return response.json();
}

export async function createDish(menuId, dish) {
  if (menuId === undefined || menuId === null || menuId === "") {
    throw Object.assign(new Error("Select a menu before creating a dish."), { code: "MENU_REQUIRED" });
  }
  const token = localStorage.getItem("token") || sessionStorage.getItem("token");
  if (!token) throw Object.assign(new Error("Please log in before creating a dish."), { code: "SIGN_IN_REQUIRED", status: 401 });

  let response;
  try {
    response = await fetch(`${API_BASE}/owner/menus/${menuId}/products`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(dish),
    });
  } catch {
    throw Object.assign(new Error("Could not connect to the server"), { code: "CONNECTION_FAILED" });
  }
  if (!response.ok) {
    const text = await response.text();
    let code;
    let message = text || "Could not create dish";
    try {
      const result = JSON.parse(text);
      code = result.code;
      message = result.error || result.message || "Could not create dish";
    } catch {
      // Keep plain-text errors returned by the server.
    }
    throw Object.assign(new Error(message), { code, status: response.status });
  }
}

export async function updateDish(menuId, dishId, dish) {
  const token = localStorage.getItem("token") || sessionStorage.getItem("token");
  if (!token) throw Object.assign(new Error("Please log in before editing a dish."), { code: "SIGN_IN_REQUIRED", status: 401 });

  let response;
  try {
    response = await fetch(`${API_BASE}/owner/menus/${(menuId)}/products/${(dishId)}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(dish),
    });
  } catch {
    throw Object.assign(new Error("Could not connect to the server"), { code: "CONNECTION_FAILED" });
  }
  if (!response.ok) {
    const text = await response.text();
    let code;
    let message = text || "Could not save dish";
    try {
      const result = JSON.parse(text);
      code = result.code;
      message = result.error || result.message || "Could not save dish";
    } catch {
      // Keep plain-text errors returned by the server.
    }
    throw Object.assign(new Error(message), { code, status: response.status });
  }
  return response.json();
}

export async function getOwnedRestaurants() {
  const token = localStorage.getItem("token") || sessionStorage.getItem("token");
  if (!token) throw Object.assign(new Error("Please sign in."), { code: "SIGN_IN_REQUIRED", status: 401 });

  let response;
  try {
    response = await fetch(`${API_BASE}/owner/restaurants`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  } catch {
    throw Object.assign(new Error("Could not connect to the server"), { code: "CONNECTION_FAILED" });
  }
  if (!response.ok) {
    const text = await response.text();
    let message = text || "Could not load restaurant details";
    let code;
    try {
      const result = JSON.parse(text);
      message = result.error || result.message || message;
      code = result.code;
    } catch {
      // The caller displays its translated fallback for unknown failures.
    }
    throw Object.assign(new Error(message), { code, status: response.status });
  }
  return response.json();
}

export async function updateRestaurant(restaurantId, details) {
  const token = localStorage.getItem("token") || sessionStorage.getItem("token");
  if (!token) throw Object.assign(new Error("Please sign in."), { code: "SIGN_IN_REQUIRED", status: 401 });

  let response;
  try {
    response = await fetch(`${API_BASE}/owner/restaurants/${encodeURIComponent(restaurantId)}`, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(details),
    });
  } catch {
    throw Object.assign(new Error("Could not connect to the server"), { code: "CONNECTION_FAILED" });
  }
  if (!response.ok) {
    const text = await response.text();
    let message = text || "Could not save restaurant details";
    let code;
    try {
      const result = JSON.parse(text);
      message = result.error || result.message || message;
      code = result.code;
    } catch {
      // The caller displays its translated fallback for unknown failures.
    }
    throw Object.assign(new Error(message), { code, status: response.status });
  }
  return response.json();
}

export async function updateMenu(menuId, details) {
  const token = localStorage.getItem("token") || sessionStorage.getItem("token");
  if (!token) throw Object.assign(new Error("Please sign in."), { code: "SIGN_IN_REQUIRED", status: 401 });

  let response;
  try {
    response = await fetch(`${API_BASE}/owner/menus/${encodeURIComponent(menuId)}`, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(details),
    });
  } catch {
    throw Object.assign(new Error("Could not connect to the server"), { code: "CONNECTION_FAILED" });
  }
  if (!response.ok) {
    const text = await response.text();
    let message = text || "Could not save menu title";
    let code;
    try {
      const result = JSON.parse(text);
      message = result.error || result.message || message;
      code = result.code;
    } catch {
      // The caller displays its translated fallback for unknown failures.
    }
    throw Object.assign(new Error(message), { code, status: response.status });
  }
  return response.json();
}

/*-------------------------------------------*/

export async function getOrders() {
  const token = localStorage.getItem("token") || sessionStorage.getItem("token");
  if (!token) throw new Error("Please log in before seeing orders.");

  let response;
  try {
    response = await fetch(`${API_BASE}/owner/orders`, {
      method: "GET",
      cache: "no-store",
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    throw new Error("Could not connect to the server");
  }

  if (!response.ok) {
    const text = await response.text();
    let message = text || "Could not load orders";
    try {
      const result = JSON.parse(text);
      message = result.error || result.message || "Could not load orders";
    } catch {
      // Keep plain-text errors returned by the server.
    }
    throw new Error(message);
  }

  return response.json();
}

async function orderAction(orderId, action) {
  const token = localStorage.getItem("token") || sessionStorage.getItem("token");
  if (!token) throw new Error("Please log in before updating orders.");

  let response;
  try {
    response = await fetch(`${API_BASE}/owner/orders/${orderId}/${action}`, {
      method: "POST",
      cache: "no-store",
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    throw new Error("Could not connect to the server");
  }

  if (!response.ok) {
    const text = await response.text();
    let message = text || "Could not update order";
    try {
      const result = JSON.parse(text);
      message = result.error || result.message || "Could not update order";
    } catch {
      // Keep plain-text errors returned by the server.
    }
    throw new Error(message);
  }

  return response.json();
}

export function acceptOrder(orderId) {
  return orderAction(orderId, "accept");
}

export function rejectOrder(orderId) {
  return orderAction(orderId, "reject");
}

export function readyOrder(orderId) {
  return orderAction(orderId, "ready");
}