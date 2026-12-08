import React, { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { io as socketIo } from "socket.io-client";
import {
  ArrowLeft,
  Clock,
  CreditCard,
  Smartphone,
  Wallet,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Ticket,
  QrCode,
} from "../components/AnimatedIcons";
import { toast } from "react-toastify";
import dayjs from "dayjs";
import PageTransition from "../components/PageTransition";
import Loader from "../components/Loader";
import api from "../utils/api";
import { useAuth } from "../context/AuthContext";
import { useViewNavigate } from "../utils/useViewNavigate";

const TIER_ORDER = [
  { key: "balcony", label: "Balcony — Executive Recliner" },
  { key: "middle", label: "Middle — Prime Center" },
  { key: "lower", label: "Lower — Classic Front" },
];

export default function SeatsPage() {
  const { showId } = useParams();
  const { user, isAdmin } = useAuth();
  const viewNavigate = useViewNavigate();

  const [show, setShow] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [step, setStep] = useState("select"); // "select" | "payment" | "confirmed"
  const [lockExpiresAt, setLockExpiresAt] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(0);

  const [paymentMethod, setPaymentMethod] = useState("card");
  const [cardNumber, setCardNumber] = useState("4532 •••• •••• 8842");
  const [cardExpiry, setCardExpiry] = useState("09/29");
  const [cardCvc, setCardCvc] = useState("412");
  const [upiId, setUpiId] = useState("cinema@upi");
  const [simulateFail, setSimulateFail] = useState(false);
  const [paymentError, setPaymentError] = useState("");
  const [processing, setProcessing] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get(`/shows/${showId}`)
      .then((res) => {
        if (active) setShow(res.data.show);
      })
      .catch(() => {
        if (active) setShow(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const socket = socketIo({ path: "/socket.io" });
    socket.emit("joinShow", showId);
    socket.on("seatUpdate", (payload) => {
      if (payload?.showId === showId && payload?.tickets) {
        setShow((prev) => (prev ? { ...prev, tickets: payload.tickets } : prev));
      }
    });

    return () => {
      active = false;
      socket.emit("leaveShow", showId);
      socket.disconnect();
    };
  }, [showId]);

  useEffect(() => {
    if (!lockExpiresAt || step !== "payment") return;
    const tick = () => {
      const rem = Math.max(0, Math.floor((lockExpiresAt - Date.now()) / 1000));
      setSecondsLeft(rem);
      if (rem === 0) {
        setStep("select");
        setLockExpiresAt(null);
        toast.warning("Seat hold expired. Please reselect your seats.");
      }
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [lockExpiresAt, step]);

  const groupedTiers = useMemo(() => {
    if (!show?.tickets) return [];
    const allSeats = Object.values(show.tickets);
    return TIER_ORDER.map((tier) => {
      const tierSeats = allSeats.filter((s) => s.tier === tier.key);
      const rowsMap = {};
      for (const seat of tierSeats) {
        if (!rowsMap[seat.row]) rowsMap[seat.row] = [];
        rowsMap[seat.row].push(seat);
      }
      const rows = Object.keys(rowsMap)
        .sort()
        .map((rowLetter) => ({
          rowLetter,
          seats: rowsMap[rowLetter].sort((a, b) => a.number - b.number),
        }));
      const price = tierSeats[0]?.price || 0;
      return { ...tier, price, rows };
    }).filter((t) => t.rows.length > 0);
  }, [show]);

  const toggleSeat = (seat) => {
    if (step !== "select") return;
    const userEmail = user?.email?.toLowerCase();
    const isLockedByOther = seat.status === "locked" && seat.lockedBy !== userEmail;
    if (seat.status === "booked" || isLockedByOther) return;

    setSelectedSeats((prev) => {
      if (prev.includes(seat.seatId)) {
        return prev.filter((id) => id !== seat.seatId);
      }
      if (prev.length >= 8) {
        toast.info("Maximum 8 seats per booking.");
        return prev;
      }
      return [...prev, seat.seatId];
    });
  };

  const subtotal = useMemo(() => {
    if (!show?.tickets) return 0;
    return selectedSeats.reduce((sum, id) => sum + Number(show.tickets[id]?.price || 0), 0);
  }, [selectedSeats, show]);

  const convenienceFee = Math.round(subtotal * 0.08);
  const totalAmount = subtotal + convenienceFee;

  const handleLockAndProceed = async () => {
    if (!user) {
      toast.info("Sign in to lock seats and complete your booking.");
      viewNavigate("/login", { state: { from: `/seats/${showId}` } });
      return;
    }
    if (isAdmin) {
      toast.warning("Admin accounts cannot book tickets. Switch to a customer account.");
      return;
    }
    if (selectedSeats.length === 0) {
      toast.warning("Select at least one seat.");
      return;
    }

    setProcessing(true);
    setPaymentError("");
    try {
      const res = await api.post(`/shows/${showId}/lock`, { seatIds: selectedSeats });
      setShow(res.data.show);
      setLockExpiresAt(res.data.lockExpiresAt);
      setStep("payment");
      toast.success("Seats held for 5 minutes!");
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not lock selected seats.");
      if (err.response?.data?.tickets) {
        setShow((prev) => (prev ? { ...prev, tickets: err.response.data.tickets } : prev));
      }
      setSelectedSeats([]);
    } finally {
      setProcessing(false);
    }
  };

  const handleReleaseSeats = async () => {
    try {
      const res = await api.post(`/shows/${showId}/unlock`, { seatIds: selectedSeats });
      setShow(res.data.show);
    } catch {
      // ignore
    }
    setLockExpiresAt(null);
    setPaymentError("");
    setStep("select");
  };

  const handleConfirmPayment = async (e) => {
    e.preventDefault();
    setProcessing(true);
    setPaymentError("");
    try {
      const res = await api.post("/bookings/create", {
        showId,
        seatIds: selectedSeats,
        paymentMethod,
        simulateFail,
      });
      setConfirmedBooking(res.data.booking);
      setStep("confirmed");
      setLockExpiresAt(null);
      toast.success("Payment successful! Your E-Ticket is ready.");
    } catch (err) {
      const msg = err.response?.data?.message || "Payment failed. Please try again.";
      setPaymentError(msg);
      toast.error(msg);
      if (err.response?.data?.paymentFailed) {
        setSimulateFail(false);
        const fresh = await api.get(`/shows/${showId}`);
        setShow(fresh.data.show);
      }
    } finally {
      setProcessing(false);
    }
  };

  if (loading) return <Loader />;

  if (!show) {
    return (
      <PageTransition>
        <main className="container" style={{ paddingBlock: "4rem", textAlign: "center" }}>
          <h1 tabIndex={-1}>Show not found</h1>
          <button type="button" className="btn btn-red" style={{ marginTop: "1rem" }} onClick={() => viewNavigate("/home")}>
            Browse Movies
          </button>
        </main>
      </PageTransition>
    );
  }

  return (
    <PageTransition>
      <main className="container" style={{ paddingTop: "2rem" }}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "1rem", marginBottom: "1.25rem" }}>
          <button
            type="button"
            className="btn btn-white-outline btn-sm"
            onClick={() => viewNavigate(`/shows/${show.movieId}`)}
          >
            <ArrowLeft size={16} /> Change Showtime
          </button>

          {step === "payment" && (
            <span className="pill pill-red" aria-live="polite">
              <Clock size={14} /> Seat Hold: {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, "0")}
            </span>
          )}
        </div>

        {/* Header Info */}
        <section className="surface-card" style={{ padding: "1.25rem 1.5rem", marginBottom: "1.75rem" }}>
          <h1 tabIndex={-1} style={{ fontSize: "clamp(1.4rem, 3vw, 2rem)", fontWeight: 700 }}>
            {show.movieName}
          </h1>
          <p style={{ color: "var(--text-secondary)", margin: "0.35rem 0 0", fontSize: "0.92rem" }}>
            {show.theatreName} ({show.location}) • {dayjs(show.showdate).format("ddd, MMM D")} at {show.showtime}
          </p>
        </section>

        {/* STEP 3: CONFIRMED E-TICKET */}
        {step === "confirmed" && confirmedBooking ? (
          <section
            className="surface-card"
            style={{
              maxWidth: 560,
              marginInline: "auto",
              padding: "2rem",
              textAlign: "center",
              border: "1px solid rgba(229, 9, 20, 0.45)",
              boxShadow: "0 24px 64px rgba(0,0,0,0.75)",
            }}
          >
            <CheckCircle2 size={54} color="#22c55e" style={{ margin: "0 auto 0.9rem" }} />
            <h2 style={{ fontSize: "1.75rem", marginBottom: "0.4rem" }}>E-Ticket Confirmed!</h2>
            <p style={{ color: "var(--text-secondary)", marginBottom: "1.5rem" }}>
              Booking ID: <strong style={{ color: "#fff" }}>{confirmedBooking.bookingId}</strong>
            </p>

            <div
              style={{
                background: "#090a10",
                border: "1px dashed rgba(255,255,255,0.22)",
                borderRadius: 14,
                padding: "1.35rem",
                textAlign: "left",
                display: "grid",
                gap: "0.65rem",
                marginBottom: "1.65rem",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>{confirmedBooking.movieName}</div>
                  <div style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                    {confirmedBooking.theatreName}
                  </div>
                </div>
                <QrCode size={48} color="#ffffff" />
              </div>
              <div style={{ fontSize: "0.88rem", color: "var(--text-secondary)" }}>
                Date &amp; Time:{" "}
                <strong style={{ color: "#fff" }}>
                  {confirmedBooking.showdate} • {confirmedBooking.showtime}
                </strong>
              </div>
              <div style={{ fontSize: "0.88rem", color: "var(--text-secondary)" }}>
                Seats:{" "}
                <strong style={{ color: "#ff6b74" }}>
                  {confirmedBooking.ticketsData.map((t) => t.seatId).join(", ")}
                </strong>
              </div>
              <div style={{ fontSize: "0.95rem", color: "#fff", fontWeight: 700 }}>
                Total Paid: ₹{confirmedBooking.totalAmount} ({confirmedBooking.paymentMethod.toUpperCase()})
              </div>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem", justifyContent: "center" }}>
              <button type="button" className="btn btn-red" onClick={() => viewNavigate("/bookings")}>
                <Ticket size={16} /> View My Bookings
              </button>
              <button type="button" className="btn btn-white" onClick={() => viewNavigate("/home")}>
                Browse More Movies
              </button>
            </div>
          </section>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "minmax(0, 1.85fr) minmax(290px, 1fr)",
              gap: "1.75rem",
              alignItems: "start",
            }}
          >
            {/* Left Area: Seat Map OR Payment Form */}
            {step === "select" ? (
              <section className="surface-card" style={{ padding: "1.5rem", overflowX: "auto" }}>
                {/* Curved Screen Graphic */}
                <div style={{ textAlign: "center", marginBottom: "2rem" }}>
                  <div
                    style={{
                      width: "75%",
                      height: 10,
                      margin: "0 auto",
                      borderRadius: "50% / 100% 100% 0 0",
                      background: "linear-gradient(90deg, transparent, #e50914, #ffffff, #e50914, transparent)",
                      boxShadow: "0 8px 26px rgba(229, 9, 20, 0.45)",
                    }}
                  />
                  <span style={{ fontSize: "0.72rem", letterSpacing: "0.24em", color: "var(--text-muted)" }}>
                    ALL EYES THIS WAY — SCREEN
                  </span>
                </div>

                {/* Seat Tiers */}
                <div style={{ display: "flex", flexDirection: "column", gap: "1.6rem" }}>
                  {groupedTiers.map((tier) => (
                    <div key={tier.key}>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          paddingBottom: "0.45rem",
                          marginBottom: "0.75rem",
                          borderBottom: "1px solid var(--border-subtle)",
                        }}
                      >
                        <strong style={{ fontSize: "0.86rem", color: "#e2e8f0" }}>{tier.label}</strong>
                        <span className="pill pill-red">₹{tier.price}</span>
                      </div>

                      <div style={{ display: "flex", flexDirection: "column", gap: "0.48rem" }}>
                        {tier.rows.map((row) => (
                          <div
                            key={row.rowLetter}
                            style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "0.4rem" }}
                          >
                            <span
                              style={{
                                width: 22,
                                fontSize: "0.76rem",
                                fontWeight: 700,
                                color: "var(--text-muted)",
                                textAlign: "center",
                              }}
                            >
                              {row.rowLetter}
                            </span>

                            <div style={{ display: "flex", gap: "0.38rem", flexWrap: "nowrap" }}>
                              {row.seats.map((seat) => {
                                const userEmail = user?.email?.toLowerCase();
                                const isSelected = selectedSeats.includes(seat.seatId);
                                const isLockedOther = seat.status === "locked" && seat.lockedBy !== userEmail;
                                const isBooked = seat.status === "booked";

                                let stateClass = "available";
                                if (isBooked) stateClass = "booked";
                                else if (isLockedOther) stateClass = "locked-other";
                                else if (isSelected) stateClass = "selected";

                                return (
                                  <button
                                    key={seat.seatId}
                                    type="button"
                                    className={`seat-btn ${stateClass}`}
                                    disabled={isBooked || isLockedOther}
                                    onClick={() => toggleSeat(seat)}
                                    aria-label={`Seat ${seat.seatId} (${tier.key}, ₹${seat.price}) - ${stateClass}`}
                                    aria-pressed={isSelected}
                                    title={`${seat.seatId} • ₹${seat.price}`}
                                  >
                                    {seat.number}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Legend */}
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "center",
                    gap: "1.25rem",
                    marginTop: "2rem",
                    paddingTop: "1.1rem",
                    borderTop: "1px solid var(--border-subtle)",
                    fontSize: "0.82rem",
                    color: "var(--text-secondary)",
                  }}
                >
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <span className="seat-btn available" style={{ width: 20, height: 20, pointerEvents: "none" }} /> Available
                  </span>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <span className="seat-btn selected" style={{ width: 20, height: 20, pointerEvents: "none" }} /> Selected
                  </span>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <span className="seat-btn locked-other" style={{ width: 20, height: 20, pointerEvents: "none" }} /> Held
                  </span>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <span className="seat-btn booked" style={{ width: 20, height: 20, pointerEvents: "none" }} /> Booked
                  </span>
                </div>
              </section>
            ) : (
              /* Payment Checkout Panel */
              <section className="surface-card" style={{ padding: "1.75rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem" }}>
                  <h2 style={{ fontSize: "1.35rem", display: "flex", alignItems: "center", gap: 8 }}>
                    <Lock size={18} color="var(--red-primary)" /> Secure Checkout
                  </h2>
                  <button type="button" className="btn btn-white-outline btn-sm" onClick={handleReleaseSeats}>
                    Edit Seats
                  </button>
                </div>

                {paymentError && (
                  <div
                    role="alert"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "0.6rem",
                      padding: "0.8rem 1rem",
                      borderRadius: 8,
                      background: "rgba(229, 9, 20, 0.14)",
                      border: "1px solid rgba(229, 9, 20, 0.5)",
                      color: "#ff8c93",
                      marginBottom: "1.2rem",
                      fontSize: "0.88rem",
                    }}
                  >
                    <AlertTriangle size={17} style={{ flexShrink: 0 }} />
                    <span>{paymentError}</span>
                  </div>
                )}

                <form onSubmit={handleConfirmPayment}>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "0.6rem", marginBottom: "1.35rem" }}>
                    {[
                      { id: "card", label: "Card", icon: <CreditCard size={16} /> },
                      { id: "upi", label: "UPI", icon: <Smartphone size={16} /> },
                      { id: "wallet", label: "Wallet", icon: <Wallet size={16} /> },
                    ].map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setPaymentMethod(m.id)}
                        className={`btn ${paymentMethod === m.id ? "btn-red" : "btn-white-outline"}`}
                        aria-pressed={paymentMethod === m.id}
                      >
                        {m.icon} {m.label}
                      </button>
                    ))}
                  </div>

                  {paymentMethod === "card" && (
                    <div>
                      <div className="form-field">
                        <label htmlFor="cc-number" className="form-label">Card Number</label>
                        <input
                          id="cc-number"
                          type="text"
                          className="form-input"
                          autoComplete="cc-number"
                          value={cardNumber}
                          onChange={(e) => setCardNumber(e.target.value)}
                          required
                        />
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.85rem" }}>
                        <div className="form-field">
                          <label htmlFor="cc-exp" className="form-label">Expiry</label>
                          <input
                            id="cc-exp"
                            type="text"
                            className="form-input"
                            autoComplete="cc-exp"
                            value={cardExpiry}
                            onChange={(e) => setCardExpiry(e.target.value)}
                            required
                          />
                        </div>
                        <div className="form-field">
                          <label htmlFor="cc-csc" className="form-label">CVV</label>
                          <input
                            id="cc-csc"
                            type="text"
                            className="form-input"
                            autoComplete="cc-csc"
                            inputMode="numeric"
                            value={cardCvc}
                            onChange={(e) => setCardCvc(e.target.value)}
                            required
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {paymentMethod === "upi" && (
                    <div className="form-field">
                      <label htmlFor="upi-id" className="form-label">UPI ID</label>
                      <input
                        id="upi-id"
                        type="text"
                        className="form-input"
                        value={upiId}
                        onChange={(e) => setUpiId(e.target.value)}
                        required
                      />
                    </div>
                  )}

                  {paymentMethod === "wallet" && (
                    <div
                      style={{
                        padding: "1rem",
                        borderRadius: 10,
                        background: "rgba(255,255,255,0.04)",
                        border: "1px solid var(--border-subtle)",
                        marginBottom: "1.15rem",
                        fontSize: "0.9rem",
                        color: "var(--text-secondary)",
                      }}
                    >
                      iMovies Express Wallet Balance: <strong style={{ color: "#22c55e" }}>₹4,500 available</strong>
                    </div>
                  )}

                  <label
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "0.6rem",
                      marginBottom: "1.25rem",
                      fontSize: "0.86rem",
                      color: "var(--text-secondary)",
                      cursor: "pointer",
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={simulateFail}
                      onChange={(e) => setSimulateFail(e.target.checked)}
                      style={{ accentColor: "#e50914", width: 17, height: 17 }}
                    />
                    Simulate payment decline (tests automatic seat-lock release &amp; retry)
                  </label>

                  <button type="submit" className="btn btn-red btn-lg" style={{ width: "100%" }} disabled={processing}>
                    {processing ? "Processing Payment..." : `Pay ₹${totalAmount}`}
                  </button>
                </form>
              </section>
            )}

            {/* Right Sidebar: Booking Summary */}
            <aside className="surface-card" style={{ padding: "1.5rem", position: "sticky", top: 90 }}>
              <h2 style={{ fontSize: "1.2rem", marginBottom: "1rem" }}>Booking Summary</h2>

              {selectedSeats.length === 0 ? (
                <p style={{ color: "var(--text-muted)", fontSize: "0.9rem", margin: 0 }}>
                  Click seats on the auditorium map to build your order.
                </p>
              ) : (
                <>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem", marginBottom: "1.1rem" }}>
                    {selectedSeats.map((id) => (
                      <span key={id} className="pill pill-red">
                        {id} • ₹{show.tickets[id]?.price}
                      </span>
                    ))}
                  </div>

                  <div style={{ display: "grid", gap: "0.55rem", fontSize: "0.92rem", color: "var(--text-secondary)" }}>
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span>Tickets ({selectedSeats.length})</span>
                      <span style={{ color: "#fff" }}>₹{subtotal}</span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span>Convenience Fee (8%)</span>
                      <span style={{ color: "#fff" }}>₹{convenienceFee}</span>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        paddingTop: "0.7rem",
                        marginTop: "0.3rem",
                        borderTop: "1px solid var(--border-subtle)",
                        fontSize: "1.08rem",
                        fontWeight: 700,
                        color: "#fff",
                      }}
                    >
                      <span>Total Payable</span>
                      <span>₹{totalAmount}</span>
                    </div>
                  </div>

                  {step === "select" && (
                    <button
                      type="button"
                      className="btn btn-red btn-lg"
                      style={{ width: "100%", marginTop: "1.25rem" }}
                      onClick={handleLockAndProceed}
                      disabled={processing}
                    >
                      {processing ? "Locking Seats..." : `Continue to Pay ₹${totalAmount}`}
                    </button>
                  )}
                </>
              )}
            </aside>
          </div>
        )}
      </main>
      <style>{`
        @media (max-width: 900px) {
          main > div:last-child {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </PageTransition>
  );
}

