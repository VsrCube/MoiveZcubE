import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { ArrowLeft, Calendar, Clock, Heart, Star, Ticket, Trash2, MessageSquare } from "../components/AnimatedIcons";
import { toast } from "react-toastify";
import dayjs from "dayjs";
import PageTransition from "../components/PageTransition";
import Loader from "../components/Loader";
import api from "../utils/api";
import { useAuth } from "../context/AuthContext";
import { useViewNavigate } from "../utils/useViewNavigate";

const MOVIE_BANNERS = {
  mov_neon_ronin: "/banners/neon-ronin-banner.jpg",
  mov_iron_monsoon: "/banners/iron-monsoon-banner.jpg",
  mov_velvet_noir: "/banners/velvet-noir-banner.jpg",
  mov_crimson_eclipse: "/banners/crimson-eclipse-banner.jpg",
};

export default function MovieDetails() {
  const { id } = useParams();
  const { user, isAdmin } = useAuth();
  const viewNavigate = useViewNavigate();

  const [movie, setMovie] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [isFavorite, setIsFavorite] = useState(false);
  const [loading, setLoading] = useState(true);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [posting, setPosting] = useState(false);

  const loadDetails = async () => {
    setLoading(true);
    try {
      const [mRes, rRes] = await Promise.all([api.get(`/movie/${id}`), api.get(`/review/movie/${id}`)]);
      setMovie(mRes.data.movie);
      setReviews(rRes.data.reviews || []);
      if (user && !isAdmin) {
        const fRes = await api.get("/favorite");
        setIsFavorite((fRes.data.favorites || []).some((f) => f.movieId === id));
      }
    } catch {
      setMovie(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetails();
  }, [id, user]);

  const handleToggleFavorite = async () => {
    if (!user) {
      toast.info("Sign in to save movies to your watchlist.");
      viewNavigate("/login");
      return;
    }
    try {
      const res = await api.post("/favorite/toggle", { movieId: id });
      setIsFavorite(res.data.favorited);
      toast.success(res.data.message);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update watchlist.");
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!user) {
      toast.info("Please sign in to post a review.");
      viewNavigate("/login");
      return;
    }
    if (comment.trim().length < 3) {
      toast.warning("Please write at least 3 characters for your review.");
      return;
    }
    setPosting(true);
    try {
      const res = await api.post("/review/add", { movieId: id, rating, comment });
      setReviews((prev) => [res.data.review, ...prev]);
      setComment("");
      setRating(5);
      const mRes = await api.get(`/movie/${id}`);
      setMovie(mRes.data.movie);
      toast.success("Review published!");
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not post review.");
    } finally {
      setPosting(false);
    }
  };

  const handleDeleteReview = async (reviewId) => {
    try {
      await api.delete(`/review/${reviewId}`);
      setReviews((prev) => prev.filter((r) => r.id !== reviewId));
      toast.success("Review removed.");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete review.");
    }
  };

  if (loading) return <Loader />;

  if (!movie) {
    return (
      <PageTransition>
        <main className="container" style={{ paddingBlock: "4rem", textAlign: "center" }}>
          <h1 tabIndex={-1} style={{ marginBottom: "1rem" }}>Movie not found</h1>
          <button type="button" className="btn btn-red" onClick={() => viewNavigate("/home")}>
            Back to Now Showing
          </button>
        </main>
      </PageTransition>
    );
  }

  return (
    <PageTransition>
      <main className="container" style={{ paddingTop: "2rem" }}>
        <button type="button" className="btn btn-white-outline btn-sm" onClick={() => viewNavigate("/home")}>
          <ArrowLeft size={16} /> Back to Movies
        </button>

        <section
          aria-label={movie.movieName}
          style={{
            position: "relative",
            marginTop: "1.25rem",
            minHeight: "clamp(360px, 50vh, 620px)",
            padding: "clamp(1.75rem, 4vw, 3.75rem) clamp(1.25rem, 4vw, 3.5rem)",
            borderRadius: "clamp(18px, 2vw, 32px)",
            overflow: "hidden",
            display: "flex",
            alignItems: "center",
            background: "#050508",
          }}
        >
          <div aria-hidden="true" style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none" }}>
            <img
              src={MOVIE_BANNERS[movie.movieId] || movie.media?.backdrop || movie.media?.poster || "/posters/default.jpg"}
              alt=""
              style={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                objectFit: "cover",
                objectPosition: "center",
                opacity: 0.78,
              }}
            />
            <div
              style={{
                position: "absolute",
                inset: 0,
                background:
                  "linear-gradient(96deg, rgba(3, 3, 6, 0.94) 0%, rgba(3, 3, 6, 0.78) 42%, rgba(8, 4, 7, 0.24) 76%, rgba(3, 3, 6, 0.38) 100%)",
              }}
            />
            <div
              style={{
                position: "absolute",
                inset: 0,
                background:
                  "linear-gradient(180deg, rgba(0, 0, 0, 0.36) 0%, transparent 25%, transparent 72%, rgba(0, 0, 0, 0.75) 100%)",
              }}
            />
          </div>

          <div style={{ position: "relative", zIndex: 1, maxWidth: 620, width: "100%" }}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginBottom: "1rem" }}>
              <span className="meta-tag" style={{ background: "rgba(229, 9, 20, 0.16)", color: "#ff9aa1" }}>
                <Star size={14} fill="#e50914" color="#e50914" />{" "}
                {movie.avgRating > 0 ? `${movie.avgRating.toFixed(1)} / 5` : "New Release"} ({reviews.length} reviews)
              </span>
              <span className="meta-tag">{movie.certification}</span>
              <span className="meta-tag">{movie.language}</span>
            </div>

            <h1 tabIndex={-1} style={{ fontSize: "clamp(2rem, 4vw, 3.1rem)", fontWeight: 700, marginBottom: "0.75rem" }}>
              {movie.movieName}
            </h1>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "1.2rem",
                color: "var(--text-secondary)",
                fontSize: "0.92rem",
                marginBottom: "1.25rem",
              }}
            >
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <Clock size={16} /> {movie.runtime} mins
              </span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <Calendar size={16} /> {dayjs(movie.releaseDate).format("MMM D, YYYY")}
              </span>
            </div>

            <p style={{ color: "#d4d7e3", fontSize: "1rem", lineHeight: 1.7, marginBottom: "1.35rem" }}>
              {movie.description}
            </p>

            <div style={{ marginBottom: "1.5rem" }}>
              <div style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: "0.45rem", fontWeight: 600 }}>
                GENRES &amp; CAST
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem", marginBottom: "0.65rem" }}>
                {movie.genres.map((g) => (
                  <span key={g} className="meta-tag">
                    {g}
                  </span>
                ))}
              </div>
              {movie.cast?.length > 0 && (
                <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem", margin: 0 }}>
                  Starring: <strong style={{ color: "#fff" }}>{movie.cast.join(", ")}</strong>
                </p>
              )}
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.85rem" }}>
              {!isAdmin ? (
                <>
                  <button
                    type="button"
                    className="btn btn-red btn-lg"
                    onClick={() => viewNavigate(`/shows/${movie.movieId}`)}
                  >
                    <Ticket size={18} /> Select Showtimes
                  </button>
                  <button type="button" className="btn btn-white btn-lg" onClick={handleToggleFavorite}>
                    <Heart size={18} fill={isFavorite ? "#e50914" : "none"} color={isFavorite ? "#e50914" : "currentColor"} />
                    {isFavorite ? "In Watchlist" : "Add to Watchlist"}
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="btn btn-red btn-lg"
                  onClick={() => viewNavigate("/admin/add-show")}
                >
                  <Ticket size={18} /> Manage in Studio
                </button>
              )}
            </div>
          </div>
        </section>

        <section style={{ marginTop: "2.75rem", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "1.75rem" }}>
          {!isAdmin && (
          <div className="surface-card" style={{ padding: "1.5rem", alignSelf: "start" }}>
            <h2 style={{ fontSize: "1.25rem", marginBottom: "0.4rem", display: "flex", alignItems: "center", gap: 8 }}>
              <MessageSquare size={19} color="var(--red-primary)" /> Write a Review
            </h2>
            <p style={{ color: "var(--text-secondary)", fontSize: "0.88rem", marginBottom: "1.15rem" }}>
              Share your experience with fellow moviegoers.
            </p>

            <form onSubmit={handleSubmitReview}>
              <div className="form-field">
                <span className="form-label">Your Rating</span>
                <div style={{ display: "flex", gap: "0.45rem" }}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      aria-label={`Rate ${star} out of 5 stars`}
                      aria-pressed={rating === star}
                      className={`btn btn-sm ${star <= rating ? "btn-red" : "btn-white-outline"}`}
                      style={{ minWidth: 42, paddingInline: "0.5rem" }}
                    >
                      <Star size={15} fill={star <= rating ? "#fff" : "none"} />
                      {star}
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-field">
                <label htmlFor="review-comment" className="form-label">
                  Review Comment
                </label>
                <textarea
                  id="review-comment"
                  rows={4}
                  className="form-textarea"
                  placeholder="How was the cinematography, sound, and story?"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  required
                />
              </div>

              <button type="submit" className="btn btn-red" style={{ width: "100%" }} disabled={posting}>
                {posting ? "Publishing..." : "Publish Review"}
              </button>
            </form>
          </div>
          )}

          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            <h2 style={{ fontSize: "1.35rem" }}>Audience Reviews ({reviews.length})</h2>
            {reviews.length === 0 ? (
              <div className="surface-card" style={{ padding: "2rem", color: "var(--text-secondary)" }}>
                No reviews yet. Be the first to rate {movie.movieName}!
              </div>
            ) : (
              reviews.map((rev) => {
                const canDelete = isAdmin || (user && rev.userEmail.toLowerCase() === user.email.toLowerCase());
                return (
                  <article key={rev.id} className="surface-card" style={{ padding: "1.2rem" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
                      <div>
                        <strong style={{ fontSize: "0.95rem" }}>{rev.username}</strong>
                        <span style={{ color: "var(--text-muted)", fontSize: "0.78rem", marginLeft: 8 }}>
                          {dayjs(rev.createdAt).format("MMM D, YYYY")}
                        </span>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <span className="pill pill-red">
                          <Star size={12} fill="#e50914" color="#e50914" /> {rev.rating}/5
                        </span>
                        {canDelete && (
                          <button
                            type="button"
                            className="btn btn-white-outline btn-sm"
                            aria-label="Delete review"
                            onClick={() => handleDeleteReview(rev.id)}
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                    <p style={{ color: "#d4d7e3", fontSize: "0.94rem", lineHeight: 1.6, margin: 0 }}>{rev.comment}</p>
                  </article>
                );
              })
            )}
          </div>
        </section>
      </main>
    </PageTransition>
  );
}
