import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Film, Ticket, Heart, ShieldCheck, LogOut, Bell, Menu, X } from "./AnimatedIcons";
import BrandLogo from "./BrandLogo";
import { useAuth } from "../context/AuthContext";
import { useViewNavigate } from "../utils/useViewNavigate";
import api from "../utils/api";

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const viewNavigate = useViewNavigate();
  const location = useLocation();
  const prefersReduced = useReducedMotion();
  const [notifications, setNotifications] = useState([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const notifRef = useRef(null);
  const navRef = useRef(null);
  const linkRefs = useRef([]);
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const [sliderStyle, setSliderStyle] = useState({ opacity: 0, width: 0, height: 0, x: 0, y: 0 });

  const navItems = useMemo(() => {
    const items = [{ to: "/home", label: "Now Showing", icon: <Film size={15} aria-hidden="true" />, match: ["/home", "/movies", "/shows", "/seats"] }];
    if (user && !isAdmin) {
      items.push(
        { to: "/bookings", label: "Bookings", icon: <Ticket size={15} aria-hidden="true" />, match: ["/bookings"] },
        { to: "/favorites", label: "Watchlist", icon: <Heart size={15} aria-hidden="true" />, match: ["/favorites"] }
      );
    }
    if (isAdmin) {
      items.push({ to: "/admin", label: "Admin Studio", icon: <ShieldCheck size={15} aria-hidden="true" />, match: ["/admin"] });
    }
    return items;
  }, [user, isAdmin]);

  const activeIdx = useMemo(() => {
    const idx = navItems.findIndex((item) =>
      item.match.some((prefix) => location.pathname === prefix || location.pathname.startsWith(`${prefix}/`))
    );
    return idx >= 0 ? idx : 0;
  }, [navItems, location.pathname]);

  const targetIdx = hoveredIdx !== null && hoveredIdx < navItems.length ? hoveredIdx : activeIdx;

  const measureSlider = useCallback(() => {
    const navEl = navRef.current;
    const itemEl = linkRefs.current[targetIdx];
    if (!navEl || !itemEl || itemEl.offsetWidth === 0) {
      setSliderStyle((prev) => (prev.opacity === 0 ? prev : { ...prev, opacity: 0 }));
      return;
    }
    setSliderStyle({
      opacity: 1,
      width: itemEl.offsetWidth,
      height: itemEl.offsetHeight,
      x: itemEl.offsetLeft,
      y: itemEl.offsetTop,
    });
  }, [targetIdx]);

  useLayoutEffect(() => {
    measureSlider();
  }, [measureSlider, mobileOpen, navItems.length]);

  useEffect(() => {
    window.addEventListener("resize", measureSlider);
    return () => window.removeEventListener("resize", measureSlider);
  }, [measureSlider]);

  useEffect(() => {
    if (!notifOpen) return undefined;
    const onPointerDown = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") setNotifOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [notifOpen]);

  useEffect(() => {
    if (!user) {
      setNotifications([]);
      return;
    }
    api
      .get("/auth/notifications")
      .then((res) => setNotifications(res.data?.notifications || []))
      .catch(() => {});
  }, [user]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const toggleNotifications = async () => {
    const next = !notifOpen;
    setNotifOpen(next);
    if (next && unreadCount > 0) {
      try {
        await api.post("/auth/notifications/read");
        setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      } catch {
        // ignore
      }
    }
  };

  const handleLogout = async () => {
    await logout();
    viewNavigate("/login");
  };

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <NavLink to="/" className="brand-mark" aria-label="iMovies Home">
          <BrandLogo size={36} />
        </NavLink>

        <button
          type="button"
          className="btn btn-white-outline btn-sm mobile-menu-btn"
          onClick={() => setMobileOpen((v) => !v)}
          aria-expanded={mobileOpen}
          aria-label="Toggle navigation menu"
          style={{ display: "none" }}
        >
          {mobileOpen ? <X size={18} /> : <Menu size={18} />}
        </button>

        <nav
          ref={navRef}
          className={`nav-links ${mobileOpen ? "open" : ""}`}
          aria-label="Primary navigation"
          onMouseLeave={() => setHoveredIdx(null)}
        >
          <span
            aria-hidden="true"
            className="nav-glow-slider"
            style={{
              width: sliderStyle.width,
              height: sliderStyle.height,
              transform: `translate3d(${sliderStyle.x}px, ${sliderStyle.y}px, 0)`,
              opacity: sliderStyle.opacity,
            }}
          />
          {navItems.map((item, idx) => {
            const isHighlighted = targetIdx === idx;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                ref={(el) => {
                  linkRefs.current[idx] = el;
                }}
                onMouseEnter={() => setHoveredIdx(idx)}
                onFocus={() => setHoveredIdx(idx)}
                onBlur={() => setHoveredIdx(null)}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `nav-link ${isActive ? "active" : ""} ${isHighlighted ? "is-highlighted" : ""}`
                }
              >
                {item.icon}
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", position: "relative" }}>
          {user ? (
            <>
              {!isAdmin && (
                <div ref={notifRef} style={{ position: "relative" }}>
                  <button
                    type="button"
                    className={`icon-btn ${notifOpen ? "is-active" : ""}`}
                    onClick={toggleNotifications}
                    aria-expanded={notifOpen}
                    aria-controls="notifications-popover"
                    aria-label={`Notifications (${unreadCount} unread)`}
                    style={{
                      position: "relative",
                      width: 38,
                      height: 38,
                      background: notifOpen ? "rgba(229, 9, 20, 0.24)" : undefined,
                      color: notifOpen ? "#ffffff" : undefined,
                    }}
                  >
                    <Bell size={16} />
                    {unreadCount > 0 && (
                      <span
                        style={{
                          position: "absolute",
                          top: 5,
                          right: 6,
                          width: 8,
                          height: 8,
                          borderRadius: "50%",
                          background: "var(--red-primary)",
                          boxShadow: "0 0 8px rgba(229, 9, 20, 0.85)",
                        }}
                      />
                    )}
                  </button>

                  <AnimatePresence>
                    {notifOpen && (
                      <motion.div
                        id="notifications-popover"
                        role="dialog"
                        aria-label="Notifications"
                        className="notif-scroll"
                        initial={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.72, y: -12 }}
                        animate={prefersReduced ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
                        exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.72, y: -12 }}
                        transition={{ duration: prefersReduced ? 0.08 : 0.28, ease: [0.22, 1, 0.36, 1] }}
                        style={{
                          position: "absolute",
                          top: "calc(100% + 12px)",
                          right: 0,
                          width: "min(380px, calc(100vw - 2rem))",
                          maxHeight: 390,
                          overflowY: "auto",
                          padding: "1.2rem 1.25rem",
                          borderRadius: 22,
                          border: "none",
                          background: "linear-gradient(160deg, rgba(19, 19, 26, 0.98) 0%, rgba(10, 10, 14, 0.99) 100%)",
                          backdropFilter: "blur(22px)",
                          boxShadow: "0 24px 64px rgba(0, 0, 0, 0.86), 0 0 32px rgba(229, 9, 20, 0.14)",
                          transformOrigin: "top right",
                          zIndex: 120,
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            marginBottom: "1rem",
                          }}
                        >
                          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                            <strong style={{ fontSize: "0.98rem", fontFamily: "var(--font-display)", color: "#fff" }}>
                              Notifications
                            </strong>
                            <span
                              style={{
                                fontSize: "0.72rem",
                                padding: "0.14rem 0.55rem",
                                borderRadius: 999,
                                background: "rgba(255,255,255,0.08)",
                                color: "var(--text-secondary)",
                                fontWeight: 600,
                              }}
                            >
                              {notifications.length}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setNotifOpen(false)}
                            className="icon-btn"
                            style={{ width: 28, height: 28, background: "rgba(255,255,255,0.07)" }}
                            aria-label="Close notifications"
                          >
                            <X size={14} />
                          </button>
                        </div>

                        {notifications.length === 0 ? (
                          <div
                            style={{
                              padding: "1.35rem 1rem",
                              borderRadius: 14,
                              background: "rgba(255,255,255,0.025)",
                              textAlign: "center",
                              color: "var(--text-secondary)",
                              fontSize: "0.86rem",
                              lineHeight: 1.5,
                            }}
                          >
                            No alerts yet. Book a ticket to see confirmations and showtime updates here.
                          </div>
                        ) : (
                          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                            {notifications.map((n) => (
                              <div
                                key={n.id}
                                style={{
                                  padding: "0.85rem 1rem",
                                  borderRadius: 14,
                                  background: "rgba(255,255,255,0.04)",
                                }}
                              >
                                <div style={{ fontSize: "0.86rem", fontWeight: 700, color: "#fff" }}>{n.title}</div>
                                <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)", marginTop: 4, lineHeight: 1.45 }}>
                                  {n.message}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}

              <button
                type="button"
                className="icon-btn"
                title={user.username}
                aria-label={`Profile: ${user.username}`}
                onClick={() => viewNavigate(isAdmin ? "/admin" : "/profile")}
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: "50%",
                  background: "linear-gradient(135deg, rgba(229, 9, 20, 0.85), rgba(130, 10, 18, 0.92))",
                  color: "#ffffff",
                  fontFamily: "var(--font-display)",
                  fontSize: "0.84rem",
                  fontWeight: 700,
                  boxShadow: "0 2px 12px rgba(229, 9, 20, 0.28)",
                }}
              >
                {(user.username || "U")[0].toUpperCase()}
              </button>

              <button type="button" className="btn btn-red btn-sm" onClick={handleLogout} style={{ minHeight: 34 }}>
                <LogOut size={15} />
                <span>Sign Out</span>
              </button>
            </>
          ) : (
            <>
              <button type="button" className="btn btn-white btn-sm" onClick={() => viewNavigate("/login")}>
                Sign In
              </button>
              <button type="button" className="btn btn-red btn-sm" onClick={() => viewNavigate("/register")}>
                Join Free
              </button>
            </>
          )}
        </div>
      </div>
      <style>{`
        @media (max-width: 780px) {
          .mobile-menu-btn { display: inline-flex !important; }
          .nav-links {
            display: none !important;
            width: 100%;
            flex-direction: column;
            align-items: stretch;
            border-radius: 22px;
            padding: 0.5rem;
          }
          .nav-links.open { display: flex !important; }
        }
      `}</style>
    </header>
  );
}

