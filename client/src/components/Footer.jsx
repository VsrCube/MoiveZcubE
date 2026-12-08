import React from "react";
import { Link } from "react-router-dom";
import BrandLogo from "./BrandLogo";
import { useAuth } from "../context/AuthContext";

export default function Footer() {
  const { user, isAdmin } = useAuth();

  return (
    <footer
      style={{
        marginTop: "3rem",
        borderTop: "1px solid rgba(255, 255, 255, 0.06)",
        background: "#000000",
        paddingBlock: "1.25rem",
      }}
    >
      <div
        className="container"
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "1rem",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
          <div style={{ fontWeight: 700, fontSize: "1.05rem" }}>
            <BrandLogo size={26} />
          </div>
          <p style={{ color: "var(--text-muted)", fontSize: "0.82rem", margin: 0 }}>
            Real-time seats, instant e-tickets, Dolby &amp; IMAX screens.
          </p>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "1.25rem", fontSize: "0.88rem", color: "var(--text-secondary)" }}>
          <Link to="/home">Now Showing</Link>
          {user && !isAdmin && (
            <>
              <Link to="/bookings">My Tickets</Link>
              <Link to="/favorites">Watchlist</Link>
              <Link to="/profile">Account</Link>
            </>
          )}
          {isAdmin && (
            <Link to="/admin" style={{ color: "#ff737b" }}>
              Admin Studio
            </Link>
          )}
          {!user && (
            <>
              <Link to="/login">Customer Sign In</Link>
              <Link to="/admin/login" style={{ color: "#ff737b" }}>
                Theatre Admin Portal
              </Link>
            </>
          )}
        </div>
      </div>
    </footer>
  );
}
