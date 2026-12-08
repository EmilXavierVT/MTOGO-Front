import { API_BASE } from "../../utils/api";

async function customerRequest(path, method = "GET", body, { allowGuest = false, ...options } = {}) {
  const token = localStorage.getItem("token") || sessionStorage.getItem("token");
  if (!token && !allowGuest) {
    throw Object.assign(new Error("Please sign in before placing an order."), { status: 401, code: "SIGN_IN_REQUIRED" });
  }

  let response;
  try {
    response = await fetch(`${API_BASE}/customer${path}`, {
      method,
      cache: "no-store",
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
      ...options,
    });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw Object.assign(new Error("Could not connect to the server. Please check your connection."), { code: "CONNECTION_FAILED" });
  }

  if (!response.ok) {
    const text = await response.text();
    let details;
    try {
      details = JSON.parse(text);
    } catch {
      details = { error: "The server could not complete the request. Please try again." };
    }
    throw Object.assign(new Error(details.error || "Could not complete the request."),
      details, { status: response.status });
  }
  return response.json();
}

export function checkout(request) {
  return customerRequest("/orders", "POST", request, { allowGuest: true });
}

export function getOrder(orderId) {
  return customerRequest(`/orders/${encodeURIComponent(orderId)}`);
}

export function listOrders(options) {
  return customerRequest("/orders", "GET", undefined, options);
}

export function getFeedback(orderId, options) {
  return customerRequest(`/orders/${encodeURIComponent(orderId)}/feedback`, "GET", undefined, options);
}

export function submitFeedback(orderId, ratings, options) {
  return customerRequest(`/orders/${encodeURIComponent(orderId)}/feedback`, "POST", ratings, options);
}

export function searchAddresses(query, options) {
  return customerRequest(`/addresses?q=${encodeURIComponent(query)}`, "GET", undefined, { ...options, allowGuest: true });
}
