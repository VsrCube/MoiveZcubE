import React, { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { ArrowLeft, MapPin, Calendar, Clock, Armchair } from "../components/AnimatedIcons";
import dayjs from "dayjs";
import PageTransition from "../components/PageTransition";
import Loader from "../components/Loader";
import api from "../utils/api";
import { useViewNavigate } from "../utils/useViewNavigate";

function formatTime12(time24) {
  const [hStr, mStr] = (time24 || "00:00").split(":");
  const h = parseInt(hStr, 10);
  const ampm = h >= 12 ? "PM" : "AM";
  const hr = h % 12 === 0 ? 12 : h % 12;
  return `${hr}:${mStr} ${ampm}`;
}

export default function MovieShows() {
  const { movieId } = useParams();
  const viewNavigate = useViewNavigate();

  const [movie, setMovie] = useState(null);
  const [shows, setShows] = useState([]);
  const [selectedDate, setSelectedDate] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get(`/shows/getmovieshows/${movieId}`)
      .then((res) => {
        if (!active) return;
        setMovie(res.data.movie);
        const list = res.data.showData || [];
        setShows(list);
        if (list.length > 0) {
          setSelectedDate(list[0].showdate);
        }
      })
      .catch(() => {
        if (active) setMovie(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [movieId]);

  const dates = useMemo(() => Array.from(new Set(shows.map((s) => s.showdate))).sort(), [shows]);

  const groupedByTheatre = useMemo(() => {
    const filtered = shows.filter((s) => !selectedDate || s.showdate === selectedDate);
    const map = {};
    for (const s of filtered) {
      if (!map[s.theatreId]) {
        map[s.theatreId] = {
          theatreName: s.theatreName,
          location: s.location,
          balconySeatPrice: s.balconySeatPrice,
          middleSeatPrice: s.middleSeatPrice,
          lowerSeatPrice: s.lowerSeatPrice,
          shows: [],
        };
      }
      map[s.theatreId].shows.push(s);
    }
    return Object.values(map);
  }, [shows, selectedDate]);

  if (loading) return <Loader />;

  if (!movie) {
    return (
      <PageTransition>
        <main className="container" style={{ paddingBlock: "4rem", textAlign: "center" }}>
          <h1 tabIndex={-1}>Showtimes unavailable</h1>
          <button type="button" className="btn btn-red" style={{ marginTop: "1rem" }} onClick={() => viewNavigate("/home")}>
            Return Home
          </button>
        </main>
      </PageTransition>
    );
  }

  return (
    <PageTransition>
      <main className="container" style={{ paddingTop: "2rem" }}>
        <button type="button" className="btn btn-white-outline btn-sm" onClick={() => viewNavigate(`/movies/${movieId}`)}>
          <ArrowLeft size={16} /> Back to {movie.movieName}
        </button>

        {/* Movie Header Banner */}
        <section
          className="surface-card"
          style={{
            marginTop: "1.25rem",
            padding: "1.5rem",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: "1.35rem",
          }}
        >
          <img
            src={movie.media?.poster || "/posters/default.jpg"}
            alt={movie.movieName}
            style={{
              width: 78,
              height: 116,
              objectFit: "cover",
              borderRadius: 10,
              viewTransitionName: "movie-hero-poster",
            }}
          />
          <div>
            <div style={{ display: "flex", gap: "0.45rem", marginBottom: "0.45rem", flexWrap: "wrap" }}>
              <span className="meta-tag" style={{ background: "rgba(229, 9, 20, 0.16)", color: "#ff9aa1" }}>{movie.certification}</span>
              <span className="meta-tag">{movie.language}</span>
              <span className="meta-tag">
                <Clock size={12} /> {movie.runtime}m
              </span>
            </div>
            <h1 tabIndex={-1} style={{ fontSize: "clamp(1.6rem, 3vw, 2.3rem)", fontWeight: 700 }}>
              {movie.movieName} — Select Showtime
            </h1>
          </div>
        </section>

        {/* Date Selector Strip */}
        {dates.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.65rem", marginBlock: "1.75rem" }}>
            {dates.map((d) => {
              const active = d === selectedDate;
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => setSelectedDate(d)}
                  className={`btn ${active ? "btn-red" : "btn-white-outline"}`}
                  style={{ flexDirection: "column", padding: "0.55rem 1.1rem", minHeight: 60, gap: 2 }}
                  aria-pressed={active}
                >
                  <span style={{ fontSize: "0.72rem", opacity: 0.8, textTransform: "uppercase" }}>
                    {dayjs(d).format("ddd")}
                  </span>
                  <span style={{ fontSize: "0.98rem", fontWeight: 700 }}>{dayjs(d).format("MMM D")}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Theatre & Showtime Cards */}
        {groupedByTheatre.length === 0 ? (
          <div className="surface-card" style={{ padding: "3rem", textAlign: "center" }}>
            <Calendar size={34} color="var(--red-primary)" style={{ marginBottom: "0.75rem" }} />
            <p style={{ color: "var(--text-secondary)", margin: 0 }}>
              No shows scheduled for this movie on the selected date.
            </p>
          </div>
        ) : (
          <div style={{ display: "grid", gap: "1.25rem" }}>
            {groupedByTheatre.map((group) => (
              <article key={group.theatreName} className="surface-card interactive" style={{ padding: "1.6rem 1.75rem" }}>
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    gap: "1rem",
                    paddingBottom: "1.05rem",
                    marginBottom: "1.15rem",
                    borderBottom: "1px solid rgba(255, 255, 255, 0.06)",
                  }}
                >
                  <div>
                    <h2 style={{ fontSize: "1.22rem", fontWeight: 700, letterSpacing: "-0.01em" }}>
                      {group.theatreName}
                    </h2>
                    <p
                      style={{
                        color: "var(--text-secondary)",
                        fontSize: "0.86rem",
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                        margin: "0.3rem 0 0",
                      }}
                    >
                      <MapPin size={14} color="#818cf8" /> {group.location}
                    </p>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "0.45rem" }}>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem", fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                      <span style={{ padding: "0.24rem 0.7rem", borderRadius: 999, background: "rgba(255, 255, 255, 0.045)" }}>
                        Lower ₹{group.lowerSeatPrice}
                      </span>
                      <span style={{ padding: "0.24rem 0.7rem", borderRadius: 999, background: "rgba(255, 255, 255, 0.045)" }}>
                        Middle ₹{group.middleSeatPrice}
                      </span>
                      <span
                        style={{
                          padding: "0.24rem 0.7rem",
                          borderRadius: 999,
                          background: "rgba(129, 140, 248, 0.14)",
                          color: "#c7d2fe",
                          fontWeight: 600,
                        }}
                      >
                        Balcony ₹{group.balconySeatPrice}
                      </span>
                    </div>
                    <span className="surface-card-hint" style={{ fontSize: "0.74rem", color: "#a5b4fc", fontWeight: 600 }}>
                      Select showtime →
                    </span>
                  </div>
                </div>

                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.7rem" }}>
                  {group.shows.map((show) => (
                    <button
                      key={show.showId}
                      type="button"
                      className="btn btn-white-outline"
                      onClick={() => viewNavigate(`/seats/${show.showId}`)}
                      style={{
                        flexDirection: "column",
                        minWidth: 142,
                        padding: "0.62rem 1.05rem",
                        gap: 3,
                        backgroundColor: "rgba(255, 255, 255, 0.045)",
                      }}
                    >
                      <span style={{ fontSize: "0.96rem", fontWeight: 700 }}>{formatTime12(show.showtime)}</span>
                      <span style={{ fontSize: "0.73rem", opacity: 0.75, display: "inline-flex", alignItems: "center", gap: 4 }}>
                        <Armchair size={12} /> {show.availableCount} / {show.totalSeats} free
                      </span>
                    </button>
                  ))}
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
    </PageTransition>
  );
}

