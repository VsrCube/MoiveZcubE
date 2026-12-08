import React, { useEffect, useRef, useState } from "react";
import { Ticket, Calendar, MapPin, RefreshCw, XCircle, QrCode } from "../components/AnimatedIcons";
import { toast } from "react-toastify";
import dayjs from "dayjs";
import PageTransition from "../components/PageTransition";
import Loader from "../components/Loader";
import api from "../utils/api";
import { useViewNavigate } from "../utils/useViewNavigate";

const HOLD_DURATION_MS = 1400;

function HoldToCancelButton({ bookingId, onConfirm }) {
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0);
  const [cancelling, setCancelling] = useState(false);
  const rafRef = useRef(null);
  const startRef = useRef(0);
  const firedRef = useRef(false);

  const stopHold = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setHolding(false);
    if (!firedRef.current) {
      setProgress(0);
    }
  };

  useEffect(() => () => stopHold(), []);

  const startHold = (e) => {
    if (cancelling || firedRef.current) return;
    if (e.button !== undefined && e.button !== 0) return;
    setHolding(true);
    startRef.current = performance.now();

    const step = (now) => {
      const elapsed = now - startRef.current;
      const pct = Math.min(1, elapsed / HOLD_DURATION_MS);
      setProgress(pct);
      if (pct >= 1) {
        firedRef.current = true;
        rafRef.current = null;
        setHolding(false);
        setCancelling(true);
        Promise.resolve(onConfirm(bookingId)).finally(() => {
          setCancelling(false);
          firedRef.current = false;
          setProgress(0);
        });
      } else {
        rafRef.current = requestAnimationFrame(step);
      }
    };

    rafRef.current = requestAnimationFrame(step);
  };

  return (
    <button
      type="button"
      data-hold-btn="true"
      className="btn btn-red-outline btn-sm"
      disabled={cancelling}
      aria-label={`Hold to cancel booking ${bookingId}`}
      onPointerDown={startHold}
      onPointerUp={stopHold}
      onPointerLeave={stopHold}
      onPointerCancel={stopHold}
      onKeyDown={(e) => {
        if ((e.key === " " || e.key === "Enter") && !e.repeat) {
          e.preventDefault();
          startHold(e);
        }
      }}
      onKeyUp={(e) => {
        if (e.key === " " || e.key === "Enter") {
          stopHold();
        }
      }}
      style={{
        position: "relative",
        minWidth: 138,
        minHeight: 32,
        paddingInline: "0.95rem",
        overflow: "hidden",
        userSelect: "none",
        touchAction: "none",
        backgroundColor: holding ? "rgba(229, 9, 20, 0.28)" : "rgba(255, 255, 255, 0.06)",
        color: holding || progress > 0.35 ? "#ffffff" : "#fca5a5",
      }}
    >
      {/* Animated Crimson Bar Fill */}
      <span
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          backgroundColor: "#e50914",
          transform: `scaleX(${progress})`,
          transformOrigin: "left center",
          transition: holding ? "none" : "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)",
          pointerEvents: "none",
          zIndex: 0,
        }}
      />
      <span style={{ position: "relative", zIndex: 2, display: "inline-flex", alignItems: "center", gap: 6 }}>
        <XCircle size={14} />
        {cancelling ? "Cancelling..." : holding ? "Keep Holding..." : "Hold to Cancel"}
      </span>
    </button>
  );
}

export default function Bookings() {
  const viewNavigate = useViewNavigate();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [altShows, setAltShows] = useState([]);

  const loadBookings = () => {
    setLoading(true);
    api
      .get("/bookings/user")
      .then((res) => setBookings(res.data.bookings || []))
      .catch(() => toast.error("Could not fetch bookings."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadBookings();
  }, []);

  const handleCancel = async (bookingId) => {
    try {
      await api.patch(`/bookings/${bookingId}/cancel`);
      toast.success("Booking cancelled and refund initiated.");
      loadBookings();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to cancel booking.");
    }
  };

  const openReschedule = async (booking) => {
    setRescheduleTarget(booking);
    try {
      const res = await api.get(`/shows/getmovieshows/${booking.movieId}`);
      setAltShows((res.data.showData || []).filter((s) => s.showId !== booking.showId));
    } catch {
      setAltShows([]);
    }
  };

  const handleConfirmReschedule = async (newShowId) => {
    try {
      const res = await api.patch(`/bookings/${rescheduleTarget.bookingId}/reschedule`, { newShowId });
      toast.success(res.data.message);
      setRescheduleTarget(null);
      loadBookings();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not reschedule booking.");
    }
  };

  if (loading) return <Loader />;

  return (
    <PageTransition>
      <main className="container" style={{ paddingTop: "2rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem", marginBottom: "1.75rem" }}>
          <div>
            <h1 tabIndex={-1} style={{ fontSize: "clamp(1.7rem, 3vw, 2.3rem)" }}>
              My Tickets &amp; Bookings
            </h1>
            <p style={{ color: "var(--text-secondary)", margin: "0.35rem 0 0" }}>
              Access digital E-Tickets, reschedule showtimes, or cancel reservations.
            </p>
          </div>
          <button type="button" className="btn btn-red" onClick={() => viewNavigate("/home")}>
            Book Another Movie
          </button>
        </div>

        {bookings.length === 0 ? (
          <div className="surface-card" style={{ padding: "3rem", textAlign: "center" }}>
            <Ticket size={40} color="var(--red-primary)" style={{ marginBottom: "0.75rem" }} />
            <h2 style={{ fontSize: "1.25rem", marginBottom: "0.45rem" }}>No tickets booked yet</h2>
            <p style={{ color: "var(--text-secondary)", marginBottom: "1.25rem" }}>
              Pick a movie from Now Showing to reserve your seats.
            </p>
            <button type="button" className="btn btn-white" onClick={() => viewNavigate("/home")}>
              Explore Now Showing
            </button>
          </div>
        ) : (
          <div style={{ display: "grid", gap: "1.15rem" }}>
            {bookings.map((b) => {
              const isConfirmed = b.bookingStatus === "confirmed";
              return (
                <article
                  key={b.bookingId}
                  className="surface-card"
                  style={{
                    padding: "1.35rem",
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "1.25rem",
                  }}
                >
                  <div style={{ display: "flex", gap: "1.1rem", alignItems: "center", flex: "1 1 320px" }}>
                    <img
                      src={b.media?.poster || "/posters/default.jpg"}
                      alt={b.movieName}
                      style={{ width: 72, height: 108, objectFit: "cover", borderRadius: 14 }}
                    />
                    <div>
                      <div style={{ display: "flex", gap: "0.45rem", alignItems: "center", flexWrap: "wrap", marginBottom: "0.35rem" }}>
                        <span className={`pill ${isConfirmed ? "pill-red" : ""}`}>
                          {isConfirmed ? "CONFIRMED" : "CANCELLED"}
                        </span>
                        <span className="pill">{b.bookingId}</span>
                      </div>
                      <h2 style={{ fontSize: "1.2rem", fontWeight: 700 }}>{b.movieName}</h2>
                      <div style={{ color: "var(--text-secondary)", fontSize: "0.86rem", marginTop: 4, display: "grid", gap: 3 }}>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                          <MapPin size={13} color="var(--red-primary)" /> {b.theatreName}
                        </span>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                          <Calendar size={13} /> {dayjs(b.showdate).format("MMM D, YYYY")} • {b.showtime}
                        </span>
                        <span>
                          Seats: <strong style={{ color: "#fff" }}>{(b.ticketsData || []).map((t) => t.seatId).join(", ")}</strong> • Total:{" "}
                          <strong style={{ color: "#fff" }}>₹{b.totalAmount}</strong>
                        </span>
                      </div>
                    </div>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
                    <div
                      style={{
                        padding: "0.6rem",
                        borderRadius: 14,
                        background: "rgba(255,255,255,0.05)",
                        border: "1px solid var(--border-subtle)",
                        display: "grid",
                        placeItems: "center",
                      }}
                      title={`E-Ticket ${b.bookingId}`}
                    >
                      <QrCode size={36} color="#fff" />
                    </div>

                    {isConfirmed && (
                      <>
                        <button type="button" className="btn btn-white btn-sm" onClick={() => openReschedule(b)}>
                          <RefreshCw size={14} /> Reschedule
                        </button>
                        <HoldToCancelButton bookingId={b.bookingId} onConfirm={handleCancel} />
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Reschedule Picker Panel */}
        {rescheduleTarget && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="resched-title"
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(0,0,0,0.78)",
              backdropFilter: "blur(6px)",
              display: "grid",
              placeItems: "center",
              padding: "1.25rem",
              zIndex: 120,
            }}
          >
            <div className="surface-card" style={{ maxWidth: 520, width: "100%", padding: "1.75rem" }}>
              <h2 id="resched-title" style={{ fontSize: "1.3rem", marginBottom: "0.4rem" }}>
                Reschedule {rescheduleTarget.movieName}
              </h2>
              <p style={{ color: "var(--text-secondary)", fontSize: "0.88rem", marginBottom: "1.25rem" }}>
                Choose an alternate screening for your {(rescheduleTarget.ticketsData || []).length} seat(s):
              </p>

              {altShows.length === 0 ? (
                <p style={{ color: "var(--text-muted)" }}>No alternate showtimes available right now.</p>
              ) : (
                <div style={{ display: "grid", gap: "0.6rem", maxHeight: 280, overflowY: "auto", marginBottom: "1.25rem" }}>
                  {altShows.map((s) => (
                    <button
                      key={s.showId}
                      type="button"
                      className="btn btn-white-outline"
                      style={{ justifyContent: "space-between" }}
                      onClick={() => handleConfirmReschedule(s.showId)}
                    >
                      <span>{s.theatreName}</span>
                      <span>
                        {dayjs(s.showdate).format("MMM D")} • {s.showtime}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              <button type="button" className="btn btn-white" onClick={() => setRescheduleTarget(null)} style={{ width: "100%" }}>
                Close
              </button>
            </div>
          </div>
        )}
      </main>
    </PageTransition>
  );
}

