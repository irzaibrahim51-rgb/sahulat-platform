const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
export const SERVER_BASE = API_BASE.replace(/\/api\/?$/, "");

export function getToken() {
  return localStorage.getItem("sahulat_token");
}

export function setToken(token) {
  if (token) {
    localStorage.setItem("sahulat_token", token);
  } else {
    localStorage.removeItem("sahulat_token");
  }
}

async function request(path, options = {}) {
  const token = getToken();
  const isFormData = options.body instanceof FormData;
  const headers = {
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || data.error || "Request failed");
  }
  return data;
}

export const api = {
  // Health
  health: () => request("/health"),

  // Auth & User
  login: (payload) =>
    request("/auth/login", { method: "POST", body: JSON.stringify(payload) }),
  register: (payload) =>
    request("/auth/register", { method: "POST", body: JSON.stringify(payload) }),
  getMe: () => request("/users/me"),

  // Bookings
  createBooking: (payload) =>
    request("/bookings", { method: "POST", body: JSON.stringify(payload) }),
  getMyBookings: () => request("/bookings/my"),
  getAvailableBookings: () => request("/bookings/available"),
  getAllBookings: () => request("/bookings/all"),
  acceptBooking: (id) => request(`/bookings/${id}/accept`, { method: "PATCH" }),
  updateBookingStatus: (id, status, note) =>
    request(`/bookings/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status, note }),
    }),
  getBookingDetails: (id) => request(`/bookings/${id}`),

  // Providers
  applyProvider: (formData) =>
    request("/providers/apply", { method: "POST", body: formData }),
  getMyApplication: () => request("/providers/my-application"),
  getVerifiedProviders: () => request("/providers/verified"),
  getApplications: () => request("/providers/applications"),
  updateApplicationStatus: (id, status) =>
    request(`/providers/applications/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),

  // Notifications
  getNotifications: () => request("/notifications"),
  markNotificationRead: (id) =>
    request(`/notifications/${id}/read`, { method: "PATCH" }),
};
