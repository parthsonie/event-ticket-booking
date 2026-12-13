const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";

/**
 * Small fetch wrapper that attaches JWT tokens and extracts
 * human-readable `{ error: { message } }` errors from our Express API.
 */
async function request(path, options = {}, token = null) {
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 204) {
    return null;
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.error?.message || "Request failed. Please try again.");
  }

  return data;
}

export const authApi = {
  register: (payload) =>
    request("/api/auth/register", { method: "POST", body: JSON.stringify(payload) }),
  login: (payload) =>
    request("/api/auth/login", { method: "POST", body: JSON.stringify(payload) }),
};

export const eventsApi = {
  listUpcoming: (token) => request("/api/events", {}, token),
  search: (params, token) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && String(value).trim() !== "") {
        query.set(key, String(value).trim());
      }
    });
    const qs = query.toString();
    return request(qs ? `/api/events/search?${qs}` : "/api/events", {}, token);
  },
  create: (payload, token) =>
    request("/api/events", { method: "POST", body: JSON.stringify(payload) }, token),
  update: (id, payload, token) =>
    request(`/api/events/${id}`, { method: "PUT", body: JSON.stringify(payload) }, token),
  remove: (id, token) =>
    request(`/api/events/${id}`, { method: "DELETE" }, token),
  addSeats: (id, seats, token) =>
    request(
      `/api/events/${id}/add-seats`,
      { method: "POST", body: JSON.stringify({ seats }) },
      token
    ),
};

export const bookingsApi = {
  book: (eventId, tickets, token) =>
    request(
      `/api/events/${eventId}/book`,
      { method: "POST", body: JSON.stringify({ tickets }) },
      token
    ),
  myBookings: (token) => request("/api/bookings/me", {}, token),
  cancel: (bookingId, token) =>
    request(`/api/bookings/${bookingId}/cancel`, { method: "POST" }, token),
};

export const couponsApi = {
  validate: (payload, token) =>
    request("/api/coupons/validate", { method: "POST", body: JSON.stringify(payload) }, token),
  listAdmin: (token) => request("/api/admin/coupons", {}, token),
  createAdmin: (payload, token) =>
    request("/api/admin/coupons", { method: "POST", body: JSON.stringify(payload) }, token),
  updateAdmin: (id, payload, token) =>
    request(`/api/admin/coupons/${id}`, { method: "PATCH", body: JSON.stringify(payload) }, token),
};

export const checkoutApi = {
  checkout: (payload, token) =>
    request("/api/checkout", { method: "POST", body: JSON.stringify(payload) }, token),
  getOrder: (orderId, token) => request(`/api/orders/${orderId}`, {}, token),
};
