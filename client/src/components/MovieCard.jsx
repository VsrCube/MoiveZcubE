import React from "react";
import { Star, Clock, Heart, Ticket } from "./AnimatedIcons";
import { useViewNavigate } from "../utils/useViewNavigate";
import { useAuth } from "../context/AuthContext";

export default function MovieCard({ movie, isFavorite, onToggleFavorite }) {
  const viewNavigate = useViewNavigate();
  const { isAdmin } = useAuth();
  const poster = movie.media?.poster || "/posters/default.jpg";

  return (
    <div className="movie-card-shell">
    <article className="movie-card">
      <div className="movie-poster-wrap">
        <img
          src={poster}
          alt={`${movie.movieName} poster`}
          className="movie-poster-img"
          data-poster-id={movie.movieId}
          loading="lazy"
        />

        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "linear-gradient(to top, rgba(6,6,9,0.62) 2%, transparent 45%)",
            pointerEvents: "none",
          }}
        />

        <div
          style={{
            position: "absolute",
            top: 10,
            left: 10,
            right: 10,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <span className="pill" style={{ background: "rgba(6,6,9,0.78)", backdropFilter: "blur(8px)" }}>
            <Star size={13} fill="#e50914" color="#e50914" />
            {movie.avgRating > 0 ? movie.avgRating.toFixed(1) : "New"}
          </span>

          {onToggleFavorite && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleFavorite(movie.movieId);
              }}
              aria-label={isFavorite ? `Remove ${movie.movieName} from watchlist` : `Save ${movie.movieName} to watchlist`}
              aria-pressed={Boolean(isFavorite)}
              style={{
                width: 34,
                height: 34,
                borderRadius: "50%",
                border: "1px solid rgba(255,255,255,0.22)",
                background: isFavorite ? "var(--red-primary)" : "rgba(6,6,9,0.78)",
                color: "#fff",
                display: "grid",
                placeItems: "center",
                cursor: "pointer",
                transition: "transform 180ms var(--ease-spring), background-color 180ms ease",
              }}
            >
              <Heart size={15} fill={isFavorite ? "#fff" : "none"} />
            </button>
          )}
        </div>

        <div className="movie-card-actions">
          {!isAdmin && (
            <button
              type="button"
              className="btn btn-red btn-sm"
              style={{ flex: 1 }}
              onClick={() => viewNavigate(`/shows/${movie.movieId}`, { movieId: movie.movieId })}
            >
              <Ticket size={14} /> Book
            </button>
          )}
          <button
            type="button"
            className="btn btn-white btn-sm"
            style={{ flex: 1 }}
            onClick={() => viewNavigate(`/movies/${movie.movieId}`, { movieId: movie.movieId })}
          >
            Details
          </button>
        </div>
      </div>

      <div style={{ padding: "0.95rem 1rem 1.05rem", display: "flex", flexDirection: "column", gap: "0.45rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.5rem" }}>
          <h3 style={{ fontSize: "1.05rem", fontWeight: 700, lineHeight: 1.25 }}>{movie.movieName}</h3>
          <span className="meta-tag" style={{ fontSize: "0.7rem", padding: "0.18rem 0.55rem", flexShrink: 0 }}>
            {movie.certification}
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", color: "var(--text-secondary)", fontSize: "0.8rem" }}>
          <span>{movie.language}</span>
          <span>•</span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
            <Clock size={12} /> {movie.runtime}m
          </span>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem", marginTop: "0.2rem" }}>
          {movie.genres.slice(0, 3).map((g) => (
            <span
              key={g}
              style={{
                fontSize: "0.72rem",
                color: "var(--text-secondary)",
                background: "rgba(255,255,255,0.05)",
                padding: "0.18rem 0.55rem",
                borderRadius: 6,
              }}
            >
              {g}
            </span>
          ))}
        </div>
      </div>
    </article>
    </div>
  );
}

