import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ShieldCheck, Ticket, ArrowLeft } from "../../components/AnimatedIcons";
import BrandLogo from "../../components/BrandLogo";
import PageTransition from "../../components/PageTransition";

const CUSTOMER_BG_IMAGES = [
  "/highlights/seathold.jpg",
  "/highlights/etickets.jpg",
  "/highlights/zerofriction.jpg",
  "/banners/neon-ronin-banner.jpg",
  "/banners/velvet-noir-banner.jpg",
];

const ADMIN_BG_IMAGES = [
  "/admin-bg/console.jpg",
  "/admin-bg/telemetry.jpg",
  "/admin-bg/control-room.jpg",
  "/banners/crimson-eclipse-banner.jpg",
  "/banners/iron-monsoon-banner.jpg",
];

export default function AuthLayout({ mode = "login", role = "user", children }) {
  const isAdmin = role === "admin";
  const bgImages = isAdmin ? ADMIN_BG_IMAGES : CUSTOMER_BG_IMAGES;
  const prefersReduced = useReducedMotion();
  const [bgIdx, setBgIdx] = useState(0);

  useEffect(() => {
    setBgIdx(0);
    const timer = setInterval(() => {
      setBgIdx((i) => (i + 1) % bgImages.length);
    }, 3600);
    return () => clearInterval(timer);
  }, [bgImages.length, isAdmin]);

  return (
    <PageTransition>
      <main
        style={{
          position: "relative",
          minHeight: "100vh",
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(340px, 100%), 1fr))",
          background: "var(--bg-obsidian)",
          overflow: "hidden",
        }}
      >
        {/* 5 Crisp Rotating Widescreen Background Images (distinct sets for Customer vs Admin) */}
        <div aria-hidden="true" style={{ position: "absolute", inset: 0, pointerEvents: "none", overflow: "hidden" }}>
          <AnimatePresence mode="sync">
            <motion.img
              key={`${role}-${bgIdx}`}
              src={bgImages[bgIdx]}
              alt=""
              initial={prefersReduced ? { opacity: 0.42 } : { opacity: 0, scale: 1.04 }}
              animate={{ opacity: 0.44, scale: 1 }}
              exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.99 }}
              transition={{ duration: prefersReduced ? 0.1 : 0.95, ease: [0.22, 1, 0.36, 1] }}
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

          {/* Subtle editorial vignette so text stays crisp without muting the background */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              background:
                "linear-gradient(100deg, rgba(5, 6, 10, 0.86) 0%, rgba(5, 6, 10, 0.62) 48%, rgba(8, 8, 12, 0.42) 100%), radial-gradient(circle at 22% 28%, rgba(229, 9, 20, 0.16), transparent 58%)",
            }}
          />
        </div>

        {/* Left Editorial Showcase Panel (with center vertical divider line) */}
        <section
          aria-label="iMovies Platform Highlights"
          style={{
            position: "relative",
            zIndex: 1,
            padding: "2.25rem clamp(1.5rem, 5vw, 4rem)",
            display: "flex",
            flexDirection: "column",
            justifyContent: "flex-start",
            gap: "clamp(2.5rem, 8vh, 5.5rem)",
            borderRight: "1px solid rgba(255, 255, 255, 0.08)",
            overflow: "hidden",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem" }}>
            <Link to="/" className="brand-mark">
              <BrandLogo size={34} />
            </Link>

            <Link to="/home" className="btn btn-white-outline btn-sm">
              <ArrowLeft size={15} /> Back to Movies
            </Link>
          </div>

          <div style={{ marginBlock: 0, maxWidth: 540 }}>
            <div
              className={`eyebrow-label${isAdmin ? "" : " is-gold"}`}
              style={{ marginBottom: "1rem" }}
            >
              {isAdmin ? (
                <>
                  <ShieldCheck size={14} color="#f1f5f9" /> Studio &amp; Theatre Admin Portal
                </>
              ) : (
                "Premium Cinema Pass"
              )}
            </div>

            <h2
              style={{
                fontSize: "clamp(1.95rem, 3.2vw, 2.68rem)",
                lineHeight: 1.12,
                fontWeight: 700,
                marginBottom: "1.2rem",
                background: "linear-gradient(135deg, #ffffff 55%, #e50914 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
              }}
            >
              {isAdmin ? (
                <>
                  Command screens, showtimes
                  <br />
                  &amp; box-office telemetry.
                </>
              ) : (
                <>
                  Reserve the best seat
                  <br />
                  in the house in seconds.
                </>
              )}
            </h2>

            <p
              style={{
                color: "#c4cad6",
                fontSize: "0.96rem",
                lineHeight: 1.76,
                maxWidth: "54ch",
              }}
            >
              {isAdmin
                ? "Manage theatre seat tiers, schedule shows across auditoriums, track live occupancy, and moderate audience reviews from one obsidian studio."
                : "Enjoy real-time seat locking, instant digital E-Tickets, curated watchlists, and effortless rescheduling across IMAX & Dolby Atmos auditoriums."}
            </p>

            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.65rem",
                marginTop: "1.6rem",
                fontSize: "0.88rem",
                color: "#d4d8e4",
                background: "transparent",
                border: "none",
                padding: 0,
              }}
            >
              <Ticket size={15} color="#e50914" />
              <span>
                {isAdmin
                  ? "Real-time seat telemetry & revenue analytics"
                  : "5-minute live seat lock protection against double booking"}
              </span>
            </div>
          </div>
        </section>

        {/* Right Form Workspace */}
        <section
          style={{
            position: "relative",
            zIndex: 1,
            display: "grid",
            placeItems: "center",
            padding: "2.25rem clamp(1.25rem, 4vw, 3.5rem)",
            background: "transparent",
          }}
        >
          <div style={{ width: "100%", maxWidth: 430 }}>{children}</div>
        </section>
      </main>
    </PageTransition>
  );
}
