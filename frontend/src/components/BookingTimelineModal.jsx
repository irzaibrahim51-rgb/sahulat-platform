import { useEffect, useState } from "react";
import { api } from "../api";

export default function BookingTimelineModal({ bookingId, onClose }) {
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api
      .getBookingDetails(bookingId)
      .then((data) => {
        if (active) setBooking(data.booking);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [bookingId]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card modal-wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2>Booking Details & Timeline</h2>
            <p className="muted-text">Live status history for this request</p>
          </div>
          <button className="icon-close" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        {loading && <p className="muted-text">Loading booking details...</p>}
        {error && <div className="alert-error">{error}</div>}

        {booking && (
          <div className="timeline-body">
            <div className="detail-grid">
              <div>
                <small>Service</small>
                <strong>{booking.service}</strong>
              </div>
              <div>
                <small>Status</small>
                <span className={`status-badge status-${booking.status}`}>
                  {booking.status.replace("_", " ")}
                </span>
              </div>
              <div>
                <small>Price</small>
                <strong>PKR {booking.price?.toLocaleString() || 0}</strong>
              </div>
              <div>
                <small>Scheduled</small>
                <strong>{new Date(booking.scheduledAt).toLocaleString()}</strong>
              </div>
              <div>
                <small>Customer</small>
                <strong>{booking.customer?.name || "—"}</strong>
              </div>
              <div>
                <small>Provider</small>
                <strong>{booking.provider?.name || "Unassigned"}</strong>
              </div>
            </div>

            <div className="detail-note">
              <small>Address</small>
              <p>{booking.address}</p>
              <small>Description</small>
              <p>{booking.description}</p>
            </div>

            <h3>Status History</h3>
            <ul className="timeline-list">
              {(booking.history || []).map((entry, idx) => (
                <li key={idx} className="timeline-item">
                  <div className="timeline-dot" />
                  <div>
                    <div className="timeline-top">
                      <span className={`status-badge status-${entry.status}`}>
                        {entry.status.replace("_", " ")}
                      </span>
                      <small className="muted-text">
                        {new Date(entry.changedAt).toLocaleString()}
                      </small>
                    </div>
                    <p>{entry.note || `Updated to ${entry.status}`}</p>
                    {entry.changedBy && (
                      <small className="muted-text">
                        By {entry.changedBy.name} ({entry.changedBy.role})
                      </small>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
