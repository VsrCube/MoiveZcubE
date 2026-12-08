import React, { useEffect, useState } from "react";
import { Heart } from "../components/AnimatedIcons";
import { toast } from "react-toastify";
import PageTransition from "../components/PageTransition";
import MovieCard from "../components/MovieCard";
import Loader from "../components/Loader";
import api from "../utils/api";
import { useViewNavigate } from "../utils/useViewNavigate";

export default function Favorites() {
  const viewNavigate = useViewNavigate();
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadFavorites = () => {
    setLoading(true);
    api
      .get("/favorite")
      .then((res) => setFavorites(res.data.favorites || []))
      .catch(() => toast.error("Could not load watchlist."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadFavorites();
  }, []);

  const handleToggleFavorite = async (movieId) => {
    try {
      await api.post("/favorite/toggle", { movieId });
      setFavorites((prev) => prev.filter((m) => m.movieId !== movieId));
      toast.success("Removed from watchlist.");
    } catch {
      toast.error("Failed to remove from watchlist.");
    }
  };

  if (loading) return <Loader />;

  return (
    <PageTransition>
      <main className="container" style={{ paddingTop: "2rem" }}>
        <div style={{ marginBottom: "1.75rem" }}>
          <h1 tabIndex={-1} style={{ fontSize: "clamp(1.7rem, 3vw, 2.3rem)" }}>
            My Watchlist
          </h1>
          <p style={{ color: "var(--text-secondary)", margin: "0.35rem 0 0" }}>
            Movies saved for upcoming bookings.
          </p>
        </div>

        {favorites.length === 0 ? (
          <div className="surface-card" style={{ padding: "3rem", textAlign: "center" }}>
            <Heart size={40} color="var(--red-primary)" style={{ marginBottom: "0.75rem" }} />
            <h2 style={{ fontSize: "1.25rem", marginBottom: "0.45rem" }}>Your watchlist is empty</h2>
            <p style={{ color: "var(--text-secondary)", marginBottom: "1.25rem" }}>
              Tap the heart icon on any movie to save it here.
            </p>
            <button type="button" className="btn btn-red" onClick={() => viewNavigate("/home")}>
              Discover Movies
            </button>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))", gap: "1.35rem" }}>
            {favorites.map((movie) => (
              <MovieCard key={movie.movieId} movie={movie} isFavorite={true} onToggleFavorite={handleToggleFavorite} />
            ))}
          </div>
        )}
      </main>
    </PageTransition>
  );
}

