const API_BASE = "/api";

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: { "Content-Type": "application/json", ...(options.headers || {}) }
    });
  } catch (_) {
    throw new Error("Cannot reach the API. Make sure the backend server is running.");
  }
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.message || `Request failed (${response.status}).`);
  return body;
}

export const api = {
  customers: () => request("/customers"),
  createCustomer: data => request("/customers", { method: "POST", body: JSON.stringify(data) }),
  services: () => request("/services"),
  createService: data => request("/services", { method: "POST", body: JSON.stringify(data) }),
  updateServicePrice: (id, price) => request(`/services/${encodeURIComponent(id)}/price`, { method: "PATCH", body: JSON.stringify({ price }) })
};
