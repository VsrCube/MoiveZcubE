import React, { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, Ticket, LogIn, UserPlus, ShieldCheck } from "../components/AnimatedIcons";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import PageTransition from "../components/PageTransition";
import BrandLogo from "../components/BrandLogo";
import { useAuth } from "../context/AuthContext";
import { useViewNavigate } from "../utils/useViewNavigate";

const HERO_HIGHLIGHTS = [
  {
    id: "etickets",
    title: "Instant E-Tickets",
    detail: "Your scannable QR cinema pass arrives immediately once checkout completes.",
    image: "/highlights/etickets.jpg",
    alt: "Matte black smartphone and cinema ticket sleeve under rim lighting",
  },
  {
    id: "hold",
    title: "5-Minute Live Seat Hold",
    detail: "Real-time seat locking protects your chosen row while you confirm seats.",
    image: "/highlights/seathold.jpg",
    alt: "Plush crimson theater recliner seats inside a dark screening room",
  },
  {
    id: "friction",
    title: "Zero Booking Friction",
    detail: "Choose your movie, theatre, and recliner seats in just three quick taps.",
    image: "/highlights/zerofriction.jpg",
    alt: "Cinema projector beam shining across a dark architectural auditorium",
  },
];

export default function WelcomeLanding() {
  const { user, isAdmin } = useAuth();
  const viewNavigate = useViewNavigate();
  const prefersReduced = useReducedMotion();

  const [hoveredIdx, setHoveredIdx] = useState(1);
  const [pillBox, setPillBox] = useState({ left: 0, width: 0 });
  const btnRefs = useRef([]);
  const [tickerIdx, setTickerIdx] = useState(0);

  const authButtons = user
    ? [
        { id: "signup", label: isAdmin ? "Admin Studio" : "My Tickets", to: isAdmin ? "/admin" : "/bookings", icon: <Ticket size={14} /> },
        { id: "login", label: "Now Showing", to: "/home", icon: <ArrowRight size={14} /> },
      ]
    : [
        { id: "signup", label: "Sign Up", to: "/register", icon: <UserPlus size={14} /> },
        { id: "login", label: "Login", to: "/login", icon: <LogIn size={14} /> },
      ];

  const syncPill = useCallback((idx) => {
    const el = btnRefs.current[idx];
    if (!el) return;
    setPillBox({ left: el.offsetLeft, width: el.offsetWidth });
  }, []);

  useEffect(() => {
    syncPill(hoveredIdx);
    const onResize = () => syncPill(hoveredIdx);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [hoveredIdx, syncPill, user]);

  useEffect(() => {
    const timer = setInterval(() => {
      setTickerIdx((i) => (i + 1) % HERO_HIGHLIGHTS.length);
    }, 3400);
    return () => clearInterval(timer);
  }, []);

  const currentHighlight = HERO_HIGHLIGHTS[tickerIdx];

  return (
    <PageTransition>
      <main
        style={{
          position: "relative",
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "2rem clamp(1.25rem, 5vw, 4.5rem)",
          background: "var(--bg-obsidian)",
          overflow: "hidden",
        }}
      >
        {/* Full-bleed experimental rotating cinema background + smooth swap transition */}
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            overflow: "hidden",
            pointerEvents: "none",
          }}
        >
          <AnimatePresence mode="sync">
            <motion.img
              key={currentHighlight.id}
              src={currentHighlight.image}
              alt=""
              initial={prefersReduced ? { opacity: 0.42 } : { opacity: 0, scale: 1.06 }}
              animate={{ opacity: 0.46, scale: 1 }}
              exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.985 }}
              transition={{ duration: prefersReduced ? 0.1 : 0.9, ease: [0.22, 1, 0.36, 1] }}
              style={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                objectFit: "cover",
                objectPosition: "center",
              }}
            />
          </AnimatePresence>

          {/* Editorial contrast vignette + crimson atmosphere over background */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              background:
                "linear-gradient(96deg, rgba(2, 2, 4, 0.92) 0%, rgba(2, 2, 4, 0.72) 48%, rgba(16, 4, 6, 0.48) 100%), radial-gradient(ellipse 62% 58% at 72% 48%, rgba(229, 9, 20, 0.18) 0%, transparent 72%)",
            }}
          />
          <div
            style={{
              position: "absolute",
              inset: 0,
              background:
                "linear-gradient(180deg, rgba(0, 0, 0, 0.66) 0%, transparent 24%, transparent 74%, rgba(0, 0, 0, 0.84) 100%)",
            }}
          />
        </div>

        {/* Top Header: Brand Left + Continuous Liquid-Glass Auth Switcher Right */}
        <header
          style={{
            position: "relative",
            zIndex: 1,
            width: "min(1680px, 100%)",
            marginInline: "auto",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "1rem",
          }}
        >
          <div style={{ fontSize: "1.35rem", fontWeight: 700, fontFamily: "var(--font-display)" }}>
            <BrandLogo size={36} />
          </div>

          <nav
            aria-label="Account access"
            className="liquid-auth-dock"
            onMouseLeave={() => setHoveredIdx(1)}
          >
            <span
              aria-hidden="true"
              className="liquid-glass-droplet"
              style={{
                width: pillBox.width,
                transform: `translateX(${pillBox.left}px)`,
                opacity: pillBox.width > 0 ? 1 : 0,
              }}
            />
            {authButtons.map((btn, idx) => {
              const active = hoveredIdx === idx;
              return (
                <button
                  key={btn.id}
                  ref={(el) => {
                    btnRefs.current[idx] = el;
                  }}
                  type="button"
                  className={`liquid-auth-btn ${active ? "is-active" : ""}`}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onFocus={() => setHoveredIdx(idx)}
                  onClick={() => viewNavigate(btn.to)}
                >
                  {btn.icon}
                  <span>{btn.label}</span>
                </button>
              );
            })}
          </nav>
        </header>

        {/* Hero Grid: Left Copy + Round Red CTA | Right Top-to-Bottom Vertical Feature Ticker */}
        <section
          aria-label="Welcome to iMovies"
          style={{
            position: "relative",
            zIndex: 1,
            width: "min(1680px, 100%)",
            marginInline: "auto",
            marginBlock: "auto",
            paddingBlock: "3rem",
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(300px, 100%), 1fr))",
            gap: "2.5rem",
            alignItems: "center",
          }}
        >
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: prefersReduced ? 0.05 : 0.28, ease: [0.22, 1, 0.36, 1] }}
            style={{ textAlign: "left" }}
          >
            <div className="eyebrow-label" style={{ marginBottom: "1rem" }}>
              IMAX • DOLBY ATMOS • LIVE SEATING
            </div>

            <h1
              tabIndex={-1}
              style={{
                fontSize: "clamp(2.05rem, 4.1vw, 4.2rem)",
                fontWeight: 700,
                lineHeight: 1.06,
                letterSpacing: "-0.03em",
                marginBottom: "1rem",
              }}
            >
              Every Frame Hits Harder{" "}
              <span style={{ color: "var(--red-primary)", whiteSpace: "nowrap" }}>in the Dark.</span>
            </h1>

            <p
              style={{
                color: "var(--text-secondary)",
                fontSize: "clamp(1rem, 1.45vw, 1.12rem)",
                lineHeight: 1.6,
                maxWidth: 680,
                marginBottom: "1.75rem",
              }}
            >
              Movie ticket booking made simple — pick prime recliner seats in real time, skip every queue, and step
              straight into the screening room.
            </p>

            <div>
              <button
                type="button"
                className="btn btn-red btn-lg"
                onClick={() => viewNavigate("/home")}
              >
                <Ticket size={17} />
                <span>Book Now</span>
                <ArrowRight size={16} className="arrow-nudge" />
              </button>
            </div>
          </motion.div>

          {/* Vertical Top-to-Bottom 1-by-1 Scrolling Feature Showcase synced with background */}
          <div
            aria-live="polite"
            aria-label="Cinema highlights"
            style={{
              display: "flex",
              justifyContent: "flex-end",
              alignItems: "center",
            }}
          >
            <div
              style={{
                position: "relative",
                width: "min(460px, 100%)",
                minHeight: 120,
                padding: "1.35rem 1.65rem",
                borderRadius: 22,
                border: "none",
                background: "rgba(6, 6, 9, 0.52)",
                backdropFilter: "blur(14px)",
                overflow: "hidden",
                display: "flex",
                alignItems: "center",
              }}
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentHighlight.id}
                  initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: -26 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 26 }}
                  transition={{ duration: prefersReduced ? 0.05 : 0.42, ease: [0.22, 1, 0.36, 1] }}
                  style={{ display: "flex", alignItems: "stretch", gap: "1.1rem", width: "100%" }}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      width: 3,
                      borderRadius: 999,
                      background: "linear-gradient(180deg, #ff3d47 0%, rgba(229, 9, 20, 0.2) 100%)",
                      boxShadow: "0 0 12px rgba(229, 9, 20, 0.65)",
                      flexShrink: 0,
                    }}
                  />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div
                      style={{
                        fontFamily: "var(--font-display)",
                        fontSize: "1.22rem",
                        fontWeight: 700,
                        letterSpacing: "-0.01em",
                        color: "#ffffff",
                      }}
                    >
                      {currentHighlight.title}
                    </div>
                    <p
                      style={{
                        fontFamily: "var(--font-body)",
                        fontSize: "0.94rem",
                        color: "rgba(232, 234, 244, 0.82)",
                        margin: "0.42rem 0 0",
                        lineHeight: 1.54,
                        display: "-webkit-box",
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: "vertical",
                        overflow: "hidden",
                      }}
                    >
                      {currentHighlight.detail}
                    </p>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </section>

        <div
          style={{
            position: "relative",
            zIndex: 1,
            width: "min(1680px, 100%)",
            marginInline: "auto",
            display: "flex",
            justifyContent: "flex-end",
          }}
        >
          <button
            type="button"
            onClick={() => viewNavigate(isAdmin ? "/admin" : "/admin/login")}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.45rem",
              background: "transparent",
              border: "none",
              padding: "0.35rem 0.5rem",
              color: "var(--text-secondary)",
              fontSize: "0.84rem",
              fontWeight: 500,
              cursor: "pointer",
              transition: "color 160ms ease",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = "#ffffff")}
            onMouseLeave={(e) => (e.currentTarget.style.color = "var(--text-secondary)")}
          >
            <ShieldCheck size={14} color="#ff6b74" />
            <span>Are you an admin?</span>
          </button>
        </div>
      </main>
    </PageTransition>
  );
}
