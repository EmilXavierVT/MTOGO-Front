import { API_BASE } from "../../utils/api";

async function request(path, method = "GET") {
  const token = localStorage.getItem("token") || sessionStorage.getItem("token");
  if (!token) throw Object.assign(new Error("Log ind igen for at se dine leveringer."), { status: 401, code: "SIGN_IN_REQUIRED" });

  let response;
  try {
    response = await fetch(`${API_BASE}/courier/${path}`, {
      method,
      cache: "no-store",
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    throw Object.assign(new Error("Could not connect to the server"), { code: "CONNECTION_FAILED" });
  }
  if (!response.ok) {
    let body = {};
    try { body = await response.json(); } catch { /* The server may return an empty error response. */ }
    throw Object.assign(new Error(body.error || "Could not complete the request"), body,
      { status: response.status });
  }
  return response.status === 204 ? null : response.json();
}

export async function getDeliveryOverview() {
  const [active, available] = await Promise.all([
    request("delivery/active"),
    request("orders/available"),
  ]);
  return { active, available };
}

export function updateDelivery(orderId, action) {
  return request(`orders/${encodeURIComponent(orderId)}/delivery/${action}`, "POST");
}
