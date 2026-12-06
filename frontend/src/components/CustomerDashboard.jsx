import { useEffect, useState } from "react";
import { api } from "../api";
import { SERVICES } from "../data/services";
import BookingTimelineModal from "./BookingTimelineModal";

function getDefaultSchedule() {
  const dt = new Date(Date.now() + 2 * 60 * 60 * 1000);
  dt.setMinutes(0, 0, 0);
  const pad = (n) => String(n).padStart(2, "0");
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(
    dt.getHours()
  )}:${pad(dt.getMinutes())}`;
}

export default function CustomerDashboard({ user, preselectedService, onRefreshNotifications }) {
  const [bookings, setBookings] = useState([]);
  const [providers, setProviders] = useState([]);
  const [filterStatus, setFilterStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [selectedBookingId, setSelectedBookingId] = useState(null);

  const initialService = preselectedService || SERVICES[0];
  const [form, setForm] = useState({
    service: initialService.name,
    description: "",
    address: "",
    scheduledAt: getDefaultSchedule(),
    price: initialService.minPrice,
    provider: "",
  });

  const loadData = async () => {
    try {
      const [bData, pData] = await Promise.all([
        api.getMyBookings(),
        api.getVerifiedProviders().catch(() => ({ providers: [] })),
      ]);
      setBookings(bData.bookings || []);
      setProviders(pData.providers || []);
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      api.getMyBookings(),
      api.getVerifiedProviders().catch(() => ({ providers: [] })),
    ])
      .then(([bData, pData]) => {
        if (!active) return;
        setBookings(bData.bookings || []);
        setProviders(pData.providers || []);
      })
      .catch((err) => {
        if (active) setMessage({ type: "error", text: err.message });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleServiceChange = (e) => {
    const selectedName = e.target.value;
    const found = SERVICES.find((s) => s.name === selectedName);
    setForm((prev) => ({
      ...prev,
      service: selectedName,
      price: found ? found.minPrice : prev.price,
    }));
  };

  const handleCreateBooking = async (e) => {
    e.preventDefault();
    setMessage({ type: "", text: "" });
    setSubmitting(true);
    try {
      await api.createBooking({
        ...form,
        price: Number(form.price) || 0,
        provider: form.provider || null,
      });
      setMessage({ type: "success", text: "Booking created successfully!" });
      setForm((prev) => ({ ...prev, description: "", address: "" }));
      await loadData();
      onRefreshNotifications?.();
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (id) => {
    try {
      await api.updateBookingStatus(id, "cancelled", "Cancelled by customer");
      setMessage({ type: "success", text: "Booking cancelled." });
      await loadData();
      onRefreshNotifications?.();
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    }
  };

  const visibleBookings =
    filterStatus === "all"
      ? bookings
      : bookings.filter((b) => b.status === filterStatus);

  const stats = {
    total: bookings.length,
    active: bookings.filter((b) => ["pending", "accepted", "in_progress"].includes(b.status)).length,
    completed: bookings.filter((b) => b.status === "completed").length,
  };

  return (
    <section className="dashboard-shell">
      <div className="dashboard-header">
        <div>
          <span className="hero-tag">CUSTOMER PORTAL</span>
          <h1>Welcome, {user.name}</h1>
          <p className="muted-text">Book trusted services and track live job progress.</p>
        </div>
        <div className="dash-stats">
          <div className="stat-pill">
            <strong>{stats.total}</strong>
            <small>Total Bookings</small>
          </div>
          <div className="stat-pill">
            <strong>{stats.active}</strong>
            <small>Active</small>
          </div>
          <div className="stat-pill">
            <strong>{stats.completed}</strong>
            <small>Completed</small>
          </div>
        </div>
      </div>

      {message.text && (
        <div className={message.type === "error" ? "alert-error" : "alert-success"}>
          {message.text}
        </div>
      )}

      <div className="dashboard-grid">
        <div className="panel-card">
          <h2>Book a Service</h2>
          <form className="auth-form" onSubmit={handleCreateBooking}>
            <div className="form-group">
              <label>Service</label>
              <select value={form.service} onChange={handleServiceChange}>
                {SERVICES.map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.icon} {s.name} (PKR {s.minPrice.toLocaleString()}–{s.maxPrice.toLocaleString()})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Estimated Budget (PKR)</label>
                <input
                  type="number"
                  min={0}
                  value={form.price}
                  onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label>Preferred Date & Time</label>
                <input
                  type="datetime-local"
                  value={form.scheduledAt}
                  onChange={(e) => setForm((p) => ({ ...p, scheduledAt: e.target.value }))}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label>Address (Area / Street / City)</label>
              <input
                type="text"
                placeholder="House 14, Block 4, Gulshan-e-Iqbal, Karachi"
                value={form.address}
                onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                required
              />
            </div>

            <div className="form-group">
              <label>Problem / Task Description</label>
              <textarea
                rows={3}
                placeholder="Describe what you need help with..."
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                required
              />
            </div>

            {providers.length > 0 && (
              <div className="form-group">
                <label>Preferred Verified Provider (Optional)</label>
                <select
                  value={form.provider}
                  onChange={(e) => setForm((p) => ({ ...p, provider: e.target.value }))}
                >
                  <option value="">Any available verified provider</option>
                  {providers.map((prov) => (
                    <option key={prov._id} value={prov._id}>
                      {prov.name} ({prov.email})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <button type="submit" className="primary-btn full-width" disabled={submitting}>
              {submitting ? "Submitting..." : "Confirm Booking"}
            </button>
          </form>
        </div>

        <div className="panel-card">
          <div className="panel-top">
            <h2>My Bookings</h2>
            <div className="filter-pills">
              {["all", "pending", "accepted", "in_progress", "completed", "cancelled"].map((st) => (
                <button
                  key={st}
                  type="button"
                  className={filterStatus === st ? "pill active" : "pill"}
                  onClick={() => setFilterStatus(st)}
                >
                  {st.replace("_", " ")}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <p className="muted-text">Loading your bookings...</p>
          ) : visibleBookings.length === 0 ? (
            <div className="empty-state">
              <p>No bookings found for this filter.</p>
            </div>
          ) : (
            <div className="booking-list">
              {visibleBookings.map((b) => (
                <article key={b._id} className="booking-item">
                  <div className="booking-item-top">
                    <div>
                      <h3>{b.service}</h3>
                      <small className="muted-text">
                        {new Date(b.scheduledAt).toLocaleString()} • {b.address}
                      </small>
                    </div>
                    <span className={`status-badge status-${b.status}`}>
                      {b.status.replace("_", " ")}
                    </span>
                  </div>

                  <p className="booking-desc">{b.description}</p>

                  <div className="booking-item-footer">
                    <div className="booking-meta">
                      <span>PKR {b.price?.toLocaleString() || 0}</span>
                      <span>• Provider: {b.provider ? b.provider.name : "Waiting"}</span>
                    </div>
                    <div className="booking-actions">
                      <button
                        type="button"
                        className="btn-sm btn-outline"
                        onClick={() => setSelectedBookingId(b._id)}
                      >
                        Track History
                      </button>
                      {["pending", "accepted", "in_progress"].includes(b.status) && (
                        <button
                          type="button"
                          className="btn-sm btn-danger"
                          onClick={() => handleCancel(b._id)}
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>

      {selectedBookingId && (
        <BookingTimelineModal
          bookingId={selectedBookingId}
          onClose={() => setSelectedBookingId(null)}
        />
      )}
    </section>
  );
}
