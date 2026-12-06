import { useEffect, useState } from "react";
import { api, SERVER_BASE } from "../api";
import BookingTimelineModal from "./BookingTimelineModal";

export default function AdminDashboard({ user }) {
  const [tab, setTab] = useState("applications");
  const [applications, setApplications] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [selectedBookingId, setSelectedBookingId] = useState(null);

  const loadData = async () => {
    try {
      const [appData, bookData] = await Promise.all([
        api.getApplications(),
        api.getAllBookings(),
      ]);
      setApplications(appData.applications || []);
      setBookings(bookData.bookings || []);
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([api.getApplications(), api.getAllBookings()])
      .then(([appData, bookData]) => {
        if (!active) return;
        setApplications(appData.applications || []);
        setBookings(bookData.bookings || []);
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

  const handleDecision = async (id, status) => {
    setMessage({ type: "", text: "" });
    try {
      await api.updateApplicationStatus(id, status);
      setMessage({ type: "success", text: `Application ${status}.` });
      await loadData();
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    }
  };

  const pendingApps = applications.filter((a) => a.status === "pending").length;

  return (
    <section className="dashboard-shell">
      <div className="dashboard-header">
        <div>
          <span className="hero-tag">ADMIN CONTROL PANEL</span>
          <h1>Admin: {user.name}</h1>
          <p className="muted-text">Review provider verifications and monitor platform bookings.</p>
        </div>
        <div className="dash-stats">
          <div className="stat-pill">
            <strong>{pendingApps}</strong>
            <small>Pending Approvals</small>
          </div>
          <div className="stat-pill">
            <strong>{applications.length}</strong>
            <small>Applications</small>
          </div>
          <div className="stat-pill">
            <strong>{bookings.length}</strong>
            <small>Total Bookings</small>
          </div>
        </div>
      </div>

      {message.text && (
        <div className={message.type === "error" ? "alert-error" : "alert-success"}>
          {message.text}
        </div>
      )}

      <div className="auth-tabs dashboard-tabs">
        <button
          type="button"
          className={tab === "applications" ? "active" : ""}
          onClick={() => setTab("applications")}
        >
          Provider Applications ({applications.length})
        </button>
        <button
          type="button"
          className={tab === "bookings" ? "active" : ""}
          onClick={() => setTab("bookings")}
        >
          All Platform Bookings ({bookings.length})
        </button>
      </div>

      {loading ? (
        <div className="panel-card">
          <p className="muted-text">Loading admin data...</p>
        </div>
      ) : tab === "applications" ? (
        <div className="panel-card">
          <h2>Provider Verification Queue</h2>
          {applications.length === 0 ? (
            <div className="empty-state">
              <p>No provider applications submitted yet.</p>
            </div>
          ) : (
            <div className="booking-list">
              {applications.map((app) => (
                <article key={app._id} className="booking-item">
                  <div className="booking-item-top">
                    <div>
                      <h3>
                        {app.user?.name || "Unknown"} — {app.service}
                      </h3>
                      <small className="muted-text">
                        {app.user?.email} {app.user?.phone ? `• ${app.user.phone}` : ""} •{" "}
                        {app.experience} yrs experience
                      </small>
                    </div>
                    <span className={`status-badge status-${app.status}`}>{app.status}</span>
                  </div>
                  <p className="booking-desc">{app.description}</p>
                  <div className="booking-item-footer">
                    <a
                      href={`${SERVER_BASE}/uploads/${app.document}`}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-sm btn-outline"
                    >
                      View Document ↗
                    </a>
                    {app.status === "pending" && (
                      <div className="booking-actions">
                        <button
                          type="button"
                          className="btn-sm btn-success"
                          onClick={() => handleDecision(app._id, "approved")}
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          className="btn-sm btn-danger"
                          onClick={() => handleDecision(app._id, "rejected")}
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="panel-card">
          <h2>All Platform Bookings</h2>
          {bookings.length === 0 ? (
            <div className="empty-state">
              <p>No bookings recorded yet.</p>
            </div>
          ) : (
            <div className="booking-list">
              {bookings.map((b) => (
                <article key={b._id} className="booking-item">
                  <div className="booking-item-top">
                    <div>
                      <h3>{b.service}</h3>
                      <small className="muted-text">
                        Customer: {b.customer?.name || "—"} • Provider:{" "}
                        {b.provider?.name || "Unassigned"} •{" "}
                        {new Date(b.scheduledAt).toLocaleString()}
                      </small>
                    </div>
                    <span className={`status-badge status-${b.status}`}>
                      {b.status.replace("_", " ")}
                    </span>
                  </div>
                  <p className="booking-desc">{b.description}</p>
                  <div className="booking-item-footer">
                    <span>
                      PKR {b.price?.toLocaleString() || 0} • {b.address}
                    </span>
                    <button
                      type="button"
                      className="btn-sm btn-outline"
                      onClick={() => setSelectedBookingId(b._id)}
                    >
                      View History
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {selectedBookingId && (
        <BookingTimelineModal
          bookingId={selectedBookingId}
          onClose={() => setSelectedBookingId(null)}
        />
      )}
    </section>
  );
}
