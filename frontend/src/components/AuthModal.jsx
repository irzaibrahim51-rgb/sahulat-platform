import { useState } from "react";
import { api, setToken } from "../api";

export default function AuthModal({ initialMode = "login", onClose, onSuccess }) {
  const [mode, setMode] = useState(initialMode);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    role: "customer",
    inviteCode: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data =
        mode === "login"
          ? await api.login({ email: form.email, password: form.password })
          : await api.register(form);

      setToken(data.token);
      onSuccess(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2>{mode === "login" ? "Welcome back" : "Create your account"}</h2>
            <p className="muted-text">
              {mode === "login"
                ? "Sign in to manage bookings and services."
                : "Join Sahulat as a customer or service provider."}
            </p>
          </div>
          <button className="icon-close" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        <div className="auth-tabs">
          <button
            type="button"
            className={mode === "login" ? "active" : ""}
            onClick={() => {
              setMode("login");
              setError("");
            }}
          >
            Login
          </button>
          <button
            type="button"
            className={mode === "register" ? "active" : ""}
            onClick={() => {
              setMode("register");
              setError("");
            }}
          >
            Sign Up
          </button>
        </div>

        {error && <div className="alert-error">{error}</div>}

        <form className="auth-form" onSubmit={handleSubmit}>
          {mode === "register" && (
            <div className="form-group">
              <label>Full Name</label>
              <input
                name="name"
                type="text"
                placeholder="Ali Khan"
                value={form.name}
                onChange={handleChange}
                required
              />
            </div>
          )}

          <div className="form-group">
            <label>Email</label>
            <input
              name="email"
              type="email"
              placeholder="ali@example.com"
              value={form.email}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label>Password</label>
            <input
              name="password"
              type="password"
              placeholder="At least 6 characters"
              minLength={6}
              value={form.password}
              onChange={handleChange}
              required
            />
          </div>

          {mode === "register" && (
            <>
              <div className="form-row">
                <div className="form-group">
                  <label>Phone (optional)</label>
                  <input
                    name="phone"
                    type="tel"
                    placeholder="0300-1234567"
                    value={form.phone}
                    onChange={handleChange}
                  />
                </div>
                <div className="form-group">
                  <label>Account Role</label>
                  <select name="role" value={form.role} onChange={handleChange}>
                    <option value="customer">Customer</option>
                    <option value="provider">Service Provider</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
              </div>

              {form.role === "admin" && (
                <div className="form-group">
                  <label>Admin Invite Code</label>
                  <input
                    name="inviteCode"
                    type="password"
                    placeholder="Enter admin invite code"
                    value={form.inviteCode}
                    onChange={handleChange}
                    required
                  />
                </div>
              )}
            </>
          )}

          <button type="submit" className="primary-btn full-width" disabled={loading}>
            {loading
              ? "Please wait..."
              : mode === "login"
              ? "Login to Sahulat"
              : "Create Account"}
          </button>
        </form>
      </div>
    </div>
  );
}
