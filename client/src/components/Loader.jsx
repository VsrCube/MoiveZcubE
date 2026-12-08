import React from "react";

export default function Loader({ label = "Loading cinema experience..." }) {
  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        minHeight: "48vh",
        display: "grid",
        placeItems: "center",
        padding: "2rem",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "1rem" }}>
        <div
          style={{
            width: 44,
            height: 44,
            borderRadius: "50%",
            border: "3px solid rgba(255,255,255,0.12)",
            borderTopColor: "#e50914",
            animation: "imoviesSpin 0.8s linear infinite",
          }}
        />
        <span style={{ color: "var(--text-secondary)", fontSize: "0.92rem" }}>{label}</span>
      </div>
      <style>{`
        @keyframes imoviesSpin {
          to { transform: rotate(360deg); }
        }
        @media (prefers-reduced-motion: reduce) {
          [role="status"] > div > div { animation-duration: 2.4s !important; }
        }
      `}</style>
    </div>
  );
}

