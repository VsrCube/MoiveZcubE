import React from "react";

export default function BrandLogo({ size = 36 }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: "0.65rem" }}>
      <img
        src="/logo.png"
        alt="iMovies logo"
        width={size}
        height={size}
        style={{
          width: size,
          height: size,
          borderRadius: "50%",
          objectFit: "cover",
          border: "1.5px solid rgba(255, 255, 255, 0.28)",
          boxShadow: "0 4px 14px rgba(229, 9, 20, 0.32)",
          flexShrink: 0,
        }}
      />
      <span>
        i<span style={{ color: "var(--red-primary)" }}>Movies</span>
      </span>
    </span>
  );
}
