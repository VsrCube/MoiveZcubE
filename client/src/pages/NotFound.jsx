import React from "react";
import { Film, Home, ArrowLeft, Search } from "../components/AnimatedIcons";
import PageTransition from "../components/PageTransition";
import { useViewNavigate } from "../utils/useViewNavigate";
import { useAuth } from "../context/AuthContext";

export default function NotFound() {
  const viewNavigate = useViewNavigate();
  const { user } = useAuth();

  return (
    <PageTransition>
      <main
        style={{
          minHeight: "calc(100vh - 140px)",
          display: "grid",
          placeItems: "center",
          padding: "3rem 1.25rem",
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            width: 520,
            height: 520,
            borderRadius: "50%",
            background: "radial-gradient(circle, rgba(229,9,20,0.2), transparent 68%)",
            filter: "blur(32px)",
            pointerEvents: "none",
          }}
        />

        <div
          className="surface-card"
          style={{
            position: "relative",
            maxWidth: 580,
            width: "100%",
            padding: "clamp(2rem, 5vw, 3rem)",
            textAlign: "center",
            background: "#0a0a0e",
            border: "1px solid var(--border-subtle)",
            boxShadow: "0 24px 64px rgba(0,0,0,0.75)",
          }}
        >
          <div
            style={{
              width: 64,
              height: 64,
              margin: "0 auto 1.15rem",
              borderRadius: 16,
              background: "rgba(229,9,20,0.12)",
              border: "1px solid rgba(229,9,20,0.45)",
              display: "grid",
              placeItems: "center",
              color: "var(--red-primary)",
            }}
          >
            <Film size={30} />
          </div>

          <div
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "clamp(4rem, 10vw, 5.75rem)",
              fontWeight: 700,
              lineHeight: 0.95,
              letterSpacing: "-0.04em",
              color: "var(--red-primary)",
              marginBottom: "0.7rem",
            }}
          >
            404
          </div>

          <h1 tabIndex={-1} style={{ fontSize: "1.6rem", fontWeight: 700, marginBottom: "0.65rem" }}>
            Scene Not Found — Missing Reel
          </h1>

          <p style={{ color: "var(--text-secondary)", fontSize: "0.96rem", lineHeight: 1.6, marginBottom: "1.75rem" }}>
            The screening room or URL you requested doesn&apos;t exist in our projector archive. Head back to Now Showing
            to pick a movie or sign in to view your tickets.
          </p>

          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "0.75rem" }}>
            <button type="button" className="btn btn-red" onClick={() => viewNavigate("/home")}>
              <Home size={16} /> Back to Now Showing
            </button>
            <button type="button" className="btn btn-white" onClick={() => viewNavigate(-1)}>
              <ArrowLeft size={16} /> Previous Scene
            </button>
            {!user && (
              <button type="button" className="btn btn-white-outline" onClick={() => viewNavigate("/login")}>
                <Search size={16} /> Member Sign In
              </button>
            )}
          </div>
        </div>
      </main>
    </PageTransition>
  );
}
