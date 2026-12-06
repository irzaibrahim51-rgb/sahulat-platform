import { useCallback, useEffect, useState } from "react";
import "./App.css";
import { api, getToken, setToken } from "./api";
import { SERVICE_CATEGORIES, SERVICES } from "./data/services";
import AuthModal from "./components/AuthModal";
import CustomerDashboard from "./components/CustomerDashboard";
import ProviderDashboard from "./components/ProviderDashboard";
import AdminDashboard from "./components/AdminDashboard";

function App() {
  const [darkMode, setDarkMode] = useState(false);
  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(Boolean(getToken()));
  const [authModal, setAuthModal] = useState(null); // "login" | "register" | null
  const [view, setView] = useState("home"); // "home" | "dashboard"
  const [activeCategory, setActiveCategory] = useState("All");
  const [preselectedService, setPreselectedService] = useState(null);

  const [notifications, setNotifications] = useState([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const [dbStatus, setDbStatus] = useState(null);

  useEffect(() => {
    api
      .health()
      .then((res) => setDbStatus(res.ok ? `Connected (${res.database})` : "Disconnected"))
      .catch(() => setDbStatus("Offline"));
  }, []);

  const loadNotifications = useCallback(async () => {
    if (!getToken()) return;
    try {
      const data = await api.getNotifications();
      setNotifications(data.notifications || []);
    } catch {
      // ignore background notification errors
    }
  }, []);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      return;
    }
    api
      .getMe()
      .then((data) => {
        setUser(data.user);
        setView("dashboard");
        loadNotifications();
      })
      .catch(() => {
        setToken(null);
        setUser(null);
      })
      .finally(() => setAuthChecking(false));
  }, [loadNotifications]);

  const handleAuthSuccess = (loggedInUser) => {
    setUser(loggedInUser);
    setAuthModal(null);
    setView("dashboard");
    loadNotifications();
  };

  const handleLogout = () => {
    setToken(null);
    setUser(null);
    setNotifications([]);
    setNotifOpen(false);
    setView("home");
  };

  const handleBookService = (service) => {
    setPreselectedService(service);
    if (user) {
      setView("dashboard");
    } else {
      setAuthModal("register");
    }
  };

  const handleMarkRead = async (id) => {
    try {
      await api.markNotificationRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
    } catch {
      // ignore
    }
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const filteredServices =
    activeCategory === "All"
      ? SERVICES
      : SERVICES.filter((s) => s.category === activeCategory);

  return (
    <div className={`app ${darkMode ? "dark" : ""}`}>
      {/* NAVBAR */}
      <nav className="navbar">
        <a
          href="#home"
          className="logo"
          onClick={(e) => {
            e.preventDefault();
            setView("home");
          }}
        >
          <span className="logo-icon">S</span>
          <span>
            Sahulat<span className="logo-dot">.</span>
          </span>
        </a>

        <div className="nav-links">
          <a
            href="#home"
            onClick={(e) => {
              if (view !== "home") {
                e.preventDefault();
                setView("home");
              }
            }}
          >
            Home
          </a>
          <a
            href="#services"
            onClick={() => {
              if (view !== "home") setView("home");
            }}
          >
            Services
          </a>
          <a
            href="#about"
            onClick={() => {
              if (view !== "home") setView("home");
            }}
          >
            About
          </a>
          <a
            href="#contact"
            onClick={() => {
              if (view !== "home") setView("home");
            }}
          >
            Contact
          </a>
        </div>

        <div className="nav-actions">
          <button
            className="theme-toggle"
            onClick={() => setDarkMode((previous) => !previous)}
            aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
            title={darkMode ? "Light mode" : "Dark mode"}
          >
            {darkMode ? "☀️" : "🌙"}
          </button>

          {authChecking ? (
            <span className="muted-text" style={{ fontSize: "13px" }}>
              Loading...
            </span>
          ) : user ? (
            <>
              <div className="notif-wrapper">
                <button
                  type="button"
                  className="theme-toggle"
                  onClick={() => {
                    setNotifOpen((o) => !o);
                    loadNotifications();
                  }}
                  aria-label="Notifications"
                  title="Notifications"
                >
                  🔔
                  {unreadCount > 0 && <span className="notif-badge">{unreadCount}</span>}
                </button>

                {notifOpen && (
                  <div className="notif-dropdown">
                    <div className="notif-header">
                      <strong>Notifications</strong>
                      <small className="muted-text">{unreadCount} unread</small>
                    </div>
                    {notifications.length === 0 ? (
                      <p className="notif-empty">No notifications yet.</p>
                    ) : (
                      <ul className="notif-list">
                        {notifications.slice(0, 8).map((n) => (
                          <li
                            key={n._id}
                            className={n.isRead ? "notif-item read" : "notif-item unread"}
                            onClick={() => !n.isRead && handleMarkRead(n._id)}
                          >
                            <p>{n.message}</p>
                            <small className="muted-text">
                              {new Date(n.createdAt).toLocaleString()}
                            </small>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>

              <button
                className="login-btn"
                onClick={() => setView(view === "dashboard" ? "home" : "dashboard")}
              >
                {view === "dashboard" ? "Landing" : "Dashboard"}
              </button>
              <button className="signup-btn" onClick={handleLogout}>
                Logout
              </button>
            </>
          ) : (
            <>
              <button className="login-btn" onClick={() => setAuthModal("login")}>
                Login
              </button>
              <button className="signup-btn" onClick={() => setAuthModal("register")}>
                Get Started
              </button>
            </>
          )}
        </div>
      </nav>

      {user && view === "dashboard" ? (
        <main>
          {user.role === "customer" && (
            <CustomerDashboard
              key={preselectedService?.id || "default"}
              user={user}
              preselectedService={preselectedService}
              onRefreshNotifications={loadNotifications}
            />
          )}
          {user.role === "provider" && (
            <ProviderDashboard user={user} onRefreshNotifications={loadNotifications} />
          )}
          {user.role === "admin" && <AdminDashboard user={user} />}
        </main>
      ) : (
        <main>
          {/* HERO SECTION */}
          <section className="hero-section" id="home">
            <div className="hero-content">
              <span className="hero-tag">YOUR EVERYDAY SERVICES, SIMPLIFIED</span>

              <h1>
                Life gets easier
                <br />
                with <span>Sahulat.</span>
              </h1>

              <p>
                Book trusted home services, healthcare visits, utility support, and
                tutors with ease. Everything you need, all in one place.
              </p>

              <div className="hero-buttons">
                {user ? (
                  <button
                    type="button"
                    className="primary-btn"
                    onClick={() => setView("dashboard")}
                  >
                    Open My Dashboard ↗
                  </button>
                ) : (
                  <button
                    type="button"
                    className="primary-btn"
                    onClick={() => setAuthModal("register")}
                  >
                    Book a Service ↗
                  </button>
                )}

                <a href="#services" className="secondary-btn">
                  Explore Services
                </a>
              </div>

              <div className="hero-stats">
                <div>
                  <h3>17+</h3>
                  <p>Verified Services</p>
                </div>

                <div>
                  <h3>Trusted</h3>
                  <p>Admin-Vetted Providers</p>
                </div>

                <div>
                  <h3>Live</h3>
                  <p>Status Tracking</p>
                </div>
              </div>
            </div>

            {/* HERO VISUAL */}
            <div className="hero-visual">
              <div className="main-card">
                <div className="visual-icon">🏡</div>

                <h2>Everything you need</h2>
                <p>Home, health &amp; education made simple.</p>

                <div className="service-preview">
                  <div>🔧 <span>Home Repair &amp; AC</span></div>
                  <div>🩺 <span>Healthcare at Home</span></div>
                  <div>📚 <span>Home &amp; Coding Tutors</span></div>
                </div>
              </div>

              <div className="floating-card">
                <span className="trust-check">✓</span>
                <div>
                  <strong>Trusted Professionals</strong>
                  <small>Reliable help, whenever you need it</small>
                </div>
              </div>
            </div>
          </section>

          {/* SERVICES CATALOG */}
          <section className="services-section" id="services">
            <div className="section-heading">
              <span>WHAT WE OFFER</span>
              <h2>Services for your everyday life</h2>
              <p>Browse transparent PKR estimates and book in seconds.</p>
            </div>

            <div className="category-bar">
              {SERVICE_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={activeCategory === cat ? "pill active" : "pill"}
                  onClick={() => setActiveCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="service-grid">
              {filteredServices.map((service) => (
                <article key={service.id} className="service-card">
                  <div className="service-card-head">
                    <div className="service-icon">{service.icon}</div>
                    <span className="service-cat-tag">{service.category}</span>
                  </div>
                  <h3>{service.name}</h3>
                  <p>{service.desc}</p>
                  <div className="service-card-bottom">
                    <span className="price-range">
                      PKR {service.minPrice.toLocaleString()} – {service.maxPrice.toLocaleString()}
                    </span>
                    <button
                      type="button"
                      className="book-link-btn"
                      onClick={() => handleBookService(service)}
                    >
                      Book now ↗
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* ABOUT */}
          <section className="about-section" id="about">
            <div className="about-content">
              <span>WHY SAHULAT?</span>
              <h2>One platform. Many solutions.</h2>
              <p>
                Sahulat brings customers and verified service providers together
                through a simple, transparent, and trackable platform.
              </p>
            </div>

            <div className="about-features">
              <div>✓ Easy scheduling &amp; instant tracking</div>
              <div>✓ Admin-verified service providers</div>
              <div>✓ Clear PKR pricing estimates</div>
            </div>
          </section>
        </main>
      )}

      {/* FOOTER */}
      <footer id="contact">
        <h2>
          Sahulat<span>.</span>
        </h2>
        <p>Making everyday life easier, one service at a time.</p>

        <div className="footer-bottom">
          © 2026 Sahulat Platform. All rights reserved.
          {dbStatus && <span> • MongoDB: {dbStatus}</span>}
        </div>
      </footer>

      {authModal && (
        <AuthModal
          initialMode={authModal}
          onClose={() => setAuthModal(null)}
          onSuccess={handleAuthSuccess}
        />
      )}
    </div>
  );
}

export default App;
