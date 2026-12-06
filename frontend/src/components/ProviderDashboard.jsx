import { useEffect, useState } from "react";
import { api } from "../api";
import { SERVICES } from "../data/services";
import BookingTimelineModal from "./BookingTimelineModal";

export default function ProviderDashboard({ user, onRefreshNotifications }) {
  const [tab, setTab] = useState("available");
  const [availableBookings, setAvailableBookings] = useState([]);
  const [myBookings, setMyBookings] = useState([]);
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [selectedBookingId, setSelectedBookingId] = useState(null);

  const [appForm, setAppForm] = useState({
    service: SERVICES[0].name,
    experience: 2,
    description: "",
    document: null,
  });

  const loadData = async () => {
    try {
      const [availRes, myRes, appRes] = await Promise.all([
        api.getAvailableBookings(),
        api.getMyBookings(),
        api.getMyApplication().catch(() => ({ application: null })),
      ]);
      setAvailableBookings(availRes.bookings || []);
      setMyBookings(myRes.bookings || []);
      setApplication(appRes.application || null);
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      api.getAvailableBookings(),
      api.getMyBookings(),
      api.getMyApplication().catch(() => ({ application: null })),
    ])
      .then(([availRes, myRes, appRes]) => {
        if (!active) return;
        setAvailableBookings(availRes.bookings || []);
        setMyBookings(myRes.bookings || []);
        setApplication(appRes.application || null);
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

  const handleApply = async (e) => {
    e.preventDefault();
    setMessage({ type: "", text: "" });
    if (!appForm.document) {
      setMessage({ type: "error", text: "Please upload a verification document (PDF/JPG/PNG)." });
      return;
    }
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("service", appForm.service);
      fd.append("experience", String(appForm.experience));
      fd.append("description", appForm.description);
      fd.append("document", appForm.document);

      await api.applyProvider(fd);
      setMessage({ type: "success", text: "Verification application submitted!" });
      await loadData();
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleAccept = async (id) => {
    setMessage({ type: "", text: "" });
    try {
      await api.acceptBooking(id);
      setMessage({ type: "success", text: "Job accepted! Moved to My Jobs." });
      setTab("my");
      await loadData();
      onRefreshNotifications?.();
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    }
  };

  const handleStatusChange = async (id, status) => {
    setMessage({ type: "", text: "" });
    try {
      await api.updateBookingStatus(id, status, `Provider marked job as ${status.replace("_", " ")}`);
      setMessage({ type: "success", text: `Job marked as ${status.replace("_", " ")}.` });
      await loadData();
      onRefreshNotifications?.();
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    }
  };

  return (
    <section className="dashboard-shell">
      <div className="dashboard-header">
        <div>
          <span className="hero-tag">PROVIDER WORKSPACE</span>
          <h1>Hello, {user.name}</h1>
          <p className="muted-text">
            {user.isVerified || application?.status === "approved"
              ? "Verified Provider • Accept open requests and update job status."
              : "Submit your verification profile and start accepting jobs."}
          </p>
        </div>
        <div className="dash-stats">
          <div className="stat-pill">
            <strong>{availableBookings.length}</strong>
            <small>Open Jobs</small>
          </div>
          <div className="stat-pill">
            <strong>{myBookings.length}</strong>
            <small>My Jobs</small>
          </div>
          <div className="stat-pill">
            <strong>{user.isVerified || application?.status === "approved" ? "Verified" : application?.status || "Unverified"}</strong>
            <small>Status</small>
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
          className={tab === "available" ? "active" : ""}
          onClick={() => setTab("available")}
        >
          Available Jobs ({availableBookings.length})
        </button>
        <button
          type="button"
          className={tab === "my" ? "active" : ""}
          onClick={() => setTab("my")}
        >
          My Assigned Jobs ({myBookings.length})
        </button>
        <button
          type="button"
          className={tab === "verification" ? "active" : ""}
          onClick={() => setTab("verification")}
        >
          Verification Profile
        </button>
      </div>

      {loading ? (
        <div className="panel-card">
          <p className="muted-text">Loading provider workspace...</p>
        </div>
      ) : tab === "available" ? (
        <div className="panel-card">
          <h2>Open Customer Requests</h2>
          {availableBookings.length === 0 ? (
            <div className="empty-state">
              <p>No pending unassigned bookings right now.</p>
            </div>
          ) : (
            <div className="booking-list">
              {availableBookings.map((b) => (
                <article key={b._id} className="booking-item">
                  <div className="booking-item-top">
                    <div>
                      <h3>{b.service}</h3>
                      <small className="muted-text">
                        Customer: {b.customer?.name} {b.customer?.phone ? `(${b.customer.phone})` : ""} •{" "}
                        {new Date(b.scheduledAt).toLocaleString()}
                      </small>
                    </div>
                    <span className="status-badge status-pending">PKR {b.price?.toLocaleString() || 0}</span>
                  </div>
                  <p className="booking-desc">{b.description}</p>
                  <div className="booking-item-footer">
                    <small className="muted-text">Location: {b.address}</small>
                    <button
                      type="button"
                      className="primary-btn btn-compact"
                      onClick={() => handleAccept(b._id)}
                    >
                      Accept Job
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      ) : tab === "my" ? (
        <div className="panel-card">
          <h2>My Assigned Jobs</h2>
          {myBookings.length === 0 ? (
            <div className="empty-state">
              <p>You haven&apos;t accepted any jobs yet.</p>
            </div>
          ) : (
            <div className="booking-list">
              {myBookings.map((b) => (
                <article key={b._id} className="booking-item">
                  <div className="booking-item-top">
                    <div>
                      <h3>{b.service}</h3>
                      <small className="muted-text">
                        Customer: {b.customer?.name} • {new Date(b.scheduledAt).toLocaleString()} • {b.address}
                      </small>
                    </div>
                    <span className={`status-badge status-${b.status}`}>
                      {b.status.replace("_", " ")}
                    </span>
                  </div>
                  <p className="booking-desc">{b.description}</p>
                  <div className="booking-item-footer">
                    <span>PKR {b.price?.toLocaleString() || 0}</span>
                    <div className="booking-actions">
                      <button
                        type="button"
                        className="btn-sm btn-outline"
                        onClick={() => setSelectedBookingId(b._id)}
                      >
                        Details
                      </button>
                      {b.status === "accepted" && (
                        <button
                          type="button"
                          className="btn-sm btn-primary"
                          onClick={() => handleStatusChange(b._id, "in_progress")}
                        >
                          Start Job
                        </button>
                      )}
                      {b.status === "in_progress" && (
                        <button
                          type="button"
                          className="btn-sm btn-success"
                          onClick={() => handleStatusChange(b._id, "completed")}
                        >
                          Mark Completed
                        </button>
                      )}
                      {["accepted", "in_progress"].includes(b.status) && (
                        <button
                          type="button"
                          className="btn-sm btn-danger"
                          onClick={() => handleStatusChange(b._id, "cancelled")}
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
      ) : (
        <div className="panel-card">
          <h2>Provider Verification Application</h2>
          {application && (
            <div className="application-status-box">
              <div>
                <strong>Latest Application: {application.service}</strong>
                <p className="muted-text">
                  Experience: {application.experience} yrs • Submitted{" "}
                  {new Date(application.createdAt).toLocaleDateString()}
                </p>
              </div>
              <span className={`status-badge status-${application.status}`}>
                {application.status}
              </span>
            </div>
          )}

          {application?.status === "pending" ? (
            <p className="muted-text">
              Your application is currently under admin review. You will be notified once verified.
            </p>
          ) : application?.status === "approved" ? (
            <p className="muted-text">
              Your account is verified! Customers can also select you directly when creating bookings.
            </p>
          ) : (
            <form className="auth-form" onSubmit={handleApply}>
              <div className="form-row">
                <div className="form-group">
                  <label>Primary Service Category</label>
                  <select
                    value={appForm.service}
                    onChange={(e) => setAppForm((p) => ({ ...p, service: e.target.value }))}
                  >
                    {SERVICES.map((s) => (
                      <option key={s.id} value={s.name}>
                        {s.name} ({s.category})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Years of Experience</label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={appForm.experience}
                    onChange={(e) => setAppForm((p) => ({ ...p, experience: e.target.value }))}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Skills & Bio</label>
                <textarea
                  rows={3}
                  placeholder="Describe your certifications, tools, and areas served..."
                  value={appForm.description}
                  onChange={(e) => setAppForm((p) => ({ ...p, description: e.target.value }))}
                  required
                />
              </div>

              <div className="form-group">
                <label>CNIC / Certificate Document (PDF, JPG, PNG — max 5MB)</label>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={(e) =>
                    setAppForm((p) => ({ ...p, document: e.target.files?.[0] || null }))
                  }
                  required
                />
              </div>

              <button type="submit" className="primary-btn" disabled={submitting}>
                {submitting ? "Uploading..." : "Submit Application"}
              </button>
            </form>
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
