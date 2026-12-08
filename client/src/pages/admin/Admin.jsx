import React, { useEffect, useMemo, useState } from "react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Filler,
  Tooltip,
  Legend,
} from "chart.js";
import { Line, Bar, Doughnut } from "react-chartjs-2";
import {
  Home,
  Film,
  Building2,
  CalendarClock,
  Ticket,
  MessageSquare,
  Plus,
  Trash2,
  Search,
  Download,
  IndianRupee,
  Users,
  CheckCircle2,
  TrendingUp,
} from "lucide-react";
import { toast } from "react-toastify";
import dayjs from "dayjs";
import PageTransition from "../../components/PageTransition";
import Loader from "../../components/Loader";
import AnimatedSelect from "../../components/AnimatedSelect";
import { useAuth } from "../../context/AuthContext";
import api from "../../utils/api";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Filler,
  Tooltip,
  Legend
);

const POSTER_CHOICES = [
  "/posters/crimson-eclipse.jpg",
  "/posters/velvet-noir.jpg",
  "/posters/iron-monsoon.jpg",
  "/posters/glass-aria.jpg",
  "/posters/neon-ronin.jpg",
  "/posters/silent-harbor.jpg",
  "/posters/starlight-caravan.jpg",
  "/posters/apex-midnight.jpg",
];

function downloadCsv(filename, rows) {
  if (!rows.length) {
    toast.info("No rows match the current filter to export.");
    return;
  }
  const headers = Object.keys(rows[0]);
  const escape = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const csv = [headers.join(","), ...rows.map((r) => headers.map((h) => escape(r[h])).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export default function Admin({ initialTab = "overview" }) {
  const { user } = useAuth();

  const [tab, setTab] = useState(initialTab);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [chartView, setChartView] = useState("revenue");

  const [analytics, setAnalytics] = useState(null);
  const [movies, setMovies] = useState([]);
  const [theatres, setTheatres] = useState([]);
  const [shows, setShows] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [reviews, setReviews] = useState([]);

  // Add Movie state
  const [movieForm, setMovieForm] = useState({
    movieName: "",
    description: "",
    genres: "Action, Sci-Fi",
    releaseDate: dayjs().format("YYYY-MM-DD"),
    runtime: 130,
    certification: "UA",
    language: "English",
    cast: "Lead Actor, Co-Star",
    poster: POSTER_CHOICES[0],
    featured: false,
  });

  // Add Theatre state
  const [theatreForm, setTheatreForm] = useState({
    theatreName: "",
    location: "",
    balconyRows: 2,
    balconyCols: 10,
    middleRows: 3,
    middleCols: 10,
    lowerRows: 2,
    lowerCols: 10,
    balconySeatPrice: 420,
    middleSeatPrice: 290,
    lowerSeatPrice: 190,
  });

  // Add Show state
  const [showForm, setShowForm] = useState({
    movieId: "",
    theatreId: "",
    showdate: dayjs().add(1, "day").format("YYYY-MM-DD"),
    showtime: "19:30",
  });

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [aRes, mRes, tRes, sRes, bRes, rRes] = await Promise.all([
        api.get("/auth/admin/analytics"),
        api.get("/movie"),
        api.get("/theatre"),
        api.get("/shows"),
        api.get("/bookings/admin"),
        api.get("/review/admin"),
      ]);
      const nextAnalytics = aRes.data.analytics;
      const mList = mRes.data.movies || [];
      const tList = tRes.data.theatres || [];
      const sList = sRes.data.shows || [];
      const bList = bRes.data.bookings || [];
      const rList = rRes.data.reviews || [];

      setAnalytics(nextAnalytics);
      setMovies(mList);
      setTheatres(tList);
      setShows(sList);
      setBookings(bList);
      setReviews(rList);
      setShowForm((prev) => ({
        ...prev,
        movieId: prev.movieId || mList[0]?.movieId || "",
        theatreId: prev.theatreId || tList[0]?.theatreId || "",
      }));
    } catch {
      toast.error("Failed to load admin studio data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const overallOccupancy = useMemo(() => {
    const list = analytics?.theatreOccupancy || [];
    const totalSeats = list.reduce((s, t) => s + Number(t.totalSeats || 0), 0);
    const bookedSeats = list.reduce((s, t) => s + Number(t.bookedSeats || 0), 0);
    return totalSeats > 0 ? Math.round((bookedSeats / totalSeats) * 100) : 0;
  }, [analytics]);

  const avgOrderValue = useMemo(() => {
    if (!analytics?.confirmedBookings) return 0;
    return Math.round(analytics.totalRevenue / analytics.confirmedBookings);
  }, [analytics]);

  const handleExportReport = () => {
    const rows = filteredBookings.map((b) => ({
      BookingID: b.bookingId,
      Movie: b.movieName,
      Theatre: b.theatreName,
      Customer: b.userEmail,
      ShowDate: b.showdate,
      ShowTime: b.showtime,
      Seats: (b.ticketsData || []).map((t) => t.seatId).join(" "),
      AmountINR: b.totalAmount,
      Status: b.bookingStatus,
    }));
    downloadCsv(`imovies-bookings-${dayjs().format("YYYY-MM-DD")}.csv`, rows);
    toast.success("Bookings report exported as CSV.");
  };

  const handleAddMovie = async (e) => {
    e.preventDefault();
    try {
      await api.post("/movie/add", {
        ...movieForm,
        media: { poster: movieForm.poster, backdrop: movieForm.poster },
      });
      toast.success("Movie added to catalog!");
      setMovieForm((p) => ({ ...p, movieName: "", description: "" }));
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not add movie.");
    }
  };

  const handleDeleteMovie = async (movieId) => {
    try {
      await api.delete(`/movie/${movieId}`);
      toast.success("Movie deleted.");
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete movie.");
    }
  };

  const handleAddTheatre = async (e) => {
    e.preventDefault();
    try {
      await api.post("/theatre/add", {
        theatreName: theatreForm.theatreName,
        location: theatreForm.location,
        balconySeats: { rows: Number(theatreForm.balconyRows), cols: Number(theatreForm.balconyCols) },
        middleSeats: { rows: Number(theatreForm.middleRows), cols: Number(theatreForm.middleCols) },
        lowerSeats: { rows: Number(theatreForm.lowerRows), cols: Number(theatreForm.lowerCols) },
        balconySeatPrice: Number(theatreForm.balconySeatPrice),
        middleSeatPrice: Number(theatreForm.middleSeatPrice),
        lowerSeatPrice: Number(theatreForm.lowerSeatPrice),
      });
      toast.success("Theatre created!");
      setTheatreForm((p) => ({ ...p, theatreName: "", location: "" }));
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not create theatre.");
    }
  };

  const handleDeleteTheatre = async (theatreId) => {
    try {
      await api.delete(`/theatre/${theatreId}`);
      toast.success("Theatre deleted.");
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete theatre.");
    }
  };

  const handleAddShow = async (e) => {
    e.preventDefault();
    try {
      await api.post("/shows/add", showForm);
      toast.success("Show scheduled!");
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not schedule show.");
    }
  };

  const handleDeleteShow = async (showId) => {
    try {
      await api.delete(`/shows/${showId}`);
      toast.success("Show removed.");
      loadAll();
    } catch {
      toast.error("Failed to remove show.");
    }
  };

  const handleDeleteReview = async (id) => {
    try {
      await api.delete(`/review/${id}`);
      toast.success("Review moderated.");
      loadAll();
    } catch {
      toast.error("Failed to delete review.");
    }
  };

  const q = searchQuery.trim().toLowerCase();

  const filteredMovies = useMemo(() => {
    if (!q) return movies;
    return movies.filter(
      (m) =>
        m.movieName.toLowerCase().includes(q) ||
        m.language.toLowerCase().includes(q) ||
        m.genres.join(" ").toLowerCase().includes(q)
    );
  }, [movies, q]);

  const filteredTheatres = useMemo(() => {
    if (!q) return theatres;
    return theatres.filter(
      (t) => t.theatreName.toLowerCase().includes(q) || t.location.toLowerCase().includes(q)
    );
  }, [theatres, q]);

  const filteredShows = useMemo(() => {
    if (!q) return shows;
    return shows.filter(
      (s) =>
        s.movieName.toLowerCase().includes(q) ||
        s.theatreName.toLowerCase().includes(q) ||
        String(s.showdate).includes(q)
    );
  }, [shows, q]);

  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      const statusOk = statusFilter === "all" || b.bookingStatus === statusFilter;
      if (!statusOk) return false;
      if (!q) return true;
      return (
        b.bookingId.toLowerCase().includes(q) ||
        b.movieName.toLowerCase().includes(q) ||
        b.theatreName.toLowerCase().includes(q) ||
        String(b.userEmail || "").toLowerCase().includes(q)
      );
    });
  }, [bookings, q, statusFilter]);

  const filteredReviews = useMemo(() => {
    if (!q) return reviews;
    return reviews.filter(
      (r) =>
        r.movieName.toLowerCase().includes(q) ||
        r.username.toLowerCase().includes(q) ||
        r.comment.toLowerCase().includes(q)
    );
  }, [reviews, q]);

  if (loading) return <Loader label="Loading Admin Studio..." />;

  const revenueList = analytics?.revenueByMovie || [];
  const lineChartData = {
    labels: revenueList.map((r) => (r.movieName.length > 14 ? `${r.movieName.slice(0, 12)}…` : r.movieName)),
    datasets: [
      {
        label: "Box-Office Revenue (₹)",
        data: revenueList.map((r) => r.revenue),
        fill: true,
        tension: 0.38,
        borderColor: "#e65b4f",
        borderWidth: 2.5,
        pointRadius: 4,
        pointHoverRadius: 6,
        pointBackgroundColor: "#ffffff",
        pointBorderColor: "#e50914",
        pointBorderWidth: 2,
        backgroundColor: (ctx) => {
          const chart = ctx.chart;
          const { ctx: canvasCtx, chartArea } = chart;
          if (!chartArea) return "rgba(229, 9, 20, 0.25)";
          const gradient = canvasCtx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
          gradient.addColorStop(0, "rgba(230, 91, 79, 0.42)");
          gradient.addColorStop(0.65, "rgba(229, 9, 20, 0.12)");
          gradient.addColorStop(1, "rgba(229, 9, 20, 0.0)");
          return gradient;
        },
      },
      {
        label: "Baseline Target (₹)",
        data: revenueList.map((r) => Math.max(400, Math.round((r.revenue || 500) * 0.72))),
        fill: false,
        tension: 0.35,
        borderColor: "rgba(255, 255, 255, 0.28)",
        borderWidth: 1.5,
        borderDash: [4, 4],
        pointRadius: 0,
      },
    ],
  };

  const barChartData = {
    labels: revenueList.map((r) => (r.movieName.length > 14 ? `${r.movieName.slice(0, 12)}…` : r.movieName)),
    datasets: [
      {
        label: "Revenue (₹)",
        data: revenueList.map((r) => r.revenue),
        backgroundColor: "rgba(229, 9, 20, 0.82)",
        hoverBackgroundColor: "#ff3342",
        borderRadius: 8,
      },
    ],
  };

  const occupancyChartData = {
    labels: (analytics?.theatreOccupancy || []).map((t) => t.theatreName),
    datasets: [
      {
        label: "Booked Seats",
        data: (analytics?.theatreOccupancy || []).map((t) => t.bookedSeats || 1),
        backgroundColor: ["#e65b4f", "#e50914", "#ffffff", "#52525b"],
        borderColor: "#0f0f13",
        borderWidth: 3,
      },
    ],
  };

  const tabs = [
    { id: "overview", label: "Overview", title: "Dashboard Overview", icon: <Home size={18} /> },
    { id: "movies", label: "Movies", title: "Movies & Catalog", count: movies.length, icon: <Film size={18} /> },
    { id: "theatres", label: "Theatres", title: "Theatres & Screens", count: theatres.length, icon: <Building2 size={18} /> },
    { id: "shows", label: "Shows", title: "Showtime Schedule", count: shows.length, icon: <CalendarClock size={18} /> },
    { id: "bookings", label: "Bookings", title: "Bookings Ledger", count: bookings.length, icon: <Ticket size={18} /> },
    { id: "reviews", label: "Reviews", title: "Audience Reviews", count: reviews.length, icon: <MessageSquare size={18} /> },
  ];

  const activeMeta = tabs.find((t) => t.id === tab) || tabs[0];

  return (
    <PageTransition>
      <div className="admin-studio-canvas">
        <div className="admin-studio-shell">
          <main className="admin-studio-workspace">
            <div className="admin-studio-body">
              {/* GREETING + TITLE + SEARCH + ACTIONS */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-end",
                  flexWrap: "wrap",
                  gap: "1rem",
                }}
              >
                <div>
                  <div style={{ fontSize: "0.84rem", color: "var(--text-secondary)", marginBottom: "0.28rem" }}>
                    Welcome back, {user?.username || "Director"}
                  </div>
                  <h1 tabIndex={-1} style={{ fontSize: "clamp(1.6rem, 2.8vw, 2.15rem)", fontWeight: 700 }}>
                    {activeMeta.title}
                  </h1>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "0.65rem", flexWrap: "wrap", flex: "1 1 320px", justifyContent: "flex-end" }}>
                  <div className="admin-studio-search">
                    <Search
                      size={15}
                      aria-hidden="true"
                      style={{
                        position: "absolute",
                        left: 14,
                        top: "50%",
                        transform: "translateY(-50%)",
                        color: "rgba(255,255,255,0.45)",
                        pointerEvents: "none",
                      }}
                    />
                    <input
                      type="search"
                      aria-label="Search studio items"
                      placeholder="Type to search movies, theatres, bookings..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                  <button
                    type="button"
                    aria-label="Quick schedule showtime"
                    title="Quick schedule showtime"
                    onClick={() => setTab("shows")}
                    className="icon-btn"
                    style={{
                      width: 38,
                      height: 38,
                      background: "rgba(229, 9, 20, 0.2)",
                      color: "#ff9a9e",
                    }}
                  >
                    <Plus size={17} />
                  </button>
                  <button type="button" onClick={handleExportReport} className="admin-coral-cta">
                    <Download size={15} />
                    <span>Create Report</span>
                  </button>
                </div>
              </div>

              {/* SECTION PILLS FOR QUICK TAB SWITCHING */}
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem" }}>
                {tabs.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab(t.id)}
                    className={`btn btn-sm ${tab === t.id ? "btn-red" : "btn-white-outline"}`}
                    aria-pressed={tab === t.id}
                  >
                    {t.icon}
                    <span>{t.count !== undefined ? `${t.label} (${t.count})` : t.label}</span>
                  </button>
                ))}
              </div>

              {/* =================================================
                  OVERVIEW TAB
                 ================================================= */}
              {tab === "overview" && analytics && (
                <>
                  {/* 4 KPI METRIC CARDS */}
                  <section aria-label="Key studio metrics" className="admin-kpi-grid">
                    <div className="admin-kpi-card">
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span className="admin-kpi-icon">
                          <IndianRupee size={16} />
                        </span>
                        <button
                          type="button"
                          aria-label="Open bookings ledger"
                          onClick={() => setTab("bookings")}
                          style={{
                            background: "transparent",
                            border: "none",
                            color: "rgba(255,255,255,0.7)",
                            cursor: "pointer",
                            fontSize: "0.9rem",
                            letterSpacing: 2,
                          }}
                        >
                          •••
                        </button>
                      </div>
                      <div>
                        <div style={{ fontSize: "0.82rem", color: "rgba(255,255,255,0.78)", marginBottom: "0.3rem" }}>
                          Total Revenue
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.55rem", flexWrap: "wrap" }}>
                          <span style={{ fontSize: "1.65rem", fontWeight: 700, fontFamily: "var(--font-display)" }}>
                            ₹{analytics.totalRevenue.toLocaleString()}
                          </span>
                          <span className="admin-kpi-badge">
                            <TrendingUp size={11} /> Avg ₹{avgOrderValue.toLocaleString()}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="admin-kpi-card">
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span className="admin-kpi-icon">
                          <Ticket size={16} />
                        </span>
                        <button
                          type="button"
                          aria-label="View show schedule"
                          onClick={() => setTab("shows")}
                          style={{
                            background: "transparent",
                            border: "none",
                            color: "rgba(255,255,255,0.5)",
                            cursor: "pointer",
                            letterSpacing: 2,
                          }}
                        >
                          •••
                        </button>
                      </div>
                      <div>
                        <div style={{ fontSize: "0.82rem", color: "var(--text-secondary)", marginBottom: "0.3rem" }}>
                          Tickets Sold
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.55rem", flexWrap: "wrap" }}>
                          <span style={{ fontSize: "1.65rem", fontWeight: 700, fontFamily: "var(--font-display)" }}>
                            {analytics.totalTicketsSold}
                          </span>
                          <span className="admin-kpi-badge">{overallOccupancy}% seats</span>
                        </div>
                      </div>
                    </div>

                    <div className="admin-kpi-card">
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span className="admin-kpi-icon">
                          <CheckCircle2 size={16} />
                        </span>
                        <button
                          type="button"
                          aria-label="Inspect bookings"
                          onClick={() => setTab("bookings")}
                          style={{
                            background: "transparent",
                            border: "none",
                            color: "rgba(255,255,255,0.5)",
                            cursor: "pointer",
                            letterSpacing: 2,
                          }}
                        >
                          •••
                        </button>
                      </div>
                      <div>
                        <div style={{ fontSize: "0.82rem", color: "var(--text-secondary)", marginBottom: "0.3rem" }}>
                          Confirmed Bookings
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.55rem", flexWrap: "wrap" }}>
                          <span style={{ fontSize: "1.65rem", fontWeight: 700, fontFamily: "var(--font-display)" }}>
                            {analytics.confirmedBookings}
                          </span>
                          <span className="admin-kpi-badge">of {analytics.totalBookings} total</span>
                        </div>
                      </div>
                    </div>

                    <div className="admin-kpi-card">
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span className="admin-kpi-icon">
                          <Users size={16} />
                        </span>
                        <button
                          type="button"
                          aria-label="Manage movies"
                          onClick={() => setTab("movies")}
                          style={{
                            background: "transparent",
                            border: "none",
                            color: "rgba(255,255,255,0.5)",
                            cursor: "pointer",
                            letterSpacing: 2,
                          }}
                        >
                          •••
                        </button>
                      </div>
                      <div>
                        <div style={{ fontSize: "0.82rem", color: "var(--text-secondary)", marginBottom: "0.3rem" }}>
                          Active Movies / Shows
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.55rem", flexWrap: "wrap" }}>
                          <span style={{ fontSize: "1.65rem", fontWeight: 700, fontFamily: "var(--font-display)" }}>
                            {analytics.totalMovies} / {analytics.totalShows}
                          </span>
                          <span className="admin-kpi-badge">{analytics.totalTheatres} theatres</span>
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* MIDDLE SPLIT: CHART + STUDIO ASSISTANT */}
                  <div className="admin-split-grid">
                    {/* LEFT: REVENUE PERFORMANCE AREA CHART */}
                    <section className="admin-panel" aria-label="Box-office performance chart">
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          flexWrap: "wrap",
                          gap: "0.75rem",
                          marginBottom: "1rem",
                        }}
                      >
                        <div>
                          <h2 style={{ fontSize: "1.05rem", fontWeight: 600 }}>Box-Office Performance</h2>
                          <span style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>
                            Confirmed revenue curve across scheduled titles
                          </span>
                        </div>

                        <div style={{ display: "flex", gap: "0.35rem" }}>
                          {[
                            { id: "revenue", label: "Trend" },
                            { id: "bar", label: "By Movie" },
                            { id: "occupancy", label: "Occupancy" },
                          ].map((mode) => (
                            <button
                              key={mode.id}
                              type="button"
                              onClick={() => setChartView(mode.id)}
                              className={`chip-btn ${chartView === mode.id ? "is-active" : ""}`}
                              style={{ fontSize: "0.75rem", minHeight: 28, padding: "0.2rem 0.7rem" }}
                            >
                              {mode.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div style={{ flex: 1, minHeight: 250, position: "relative" }}>
                        {chartView === "revenue" && (
                          <Line
                            data={lineChartData}
                            options={{
                              responsive: true,
                              maintainAspectRatio: false,
                              interaction: { mode: "index", intersect: false },
                              plugins: {
                                legend: { labels: { color: "#cfd3e0", boxWidth: 10, font: { size: 11 } } },
                                tooltip: {
                                  backgroundColor: "#141418",
                                  titleColor: "#ffffff",
                                  bodyColor: "#e2e5ef",
                                  borderColor: "rgba(255,255,255,0.14)",
                                  borderWidth: 1,
                                  padding: 10,
                                },
                              },
                              scales: {
                                x: { ticks: { color: "#8e93a4", font: { size: 11 } }, grid: { display: false } },
                                y: {
                                  ticks: { color: "#8e93a4", font: { size: 11 } },
                                  grid: { color: "rgba(255,255,255,0.05)" },
                                },
                              },
                            }}
                          />
                        )}
                        {chartView === "bar" && (
                          <Bar
                            data={barChartData}
                            options={{
                              responsive: true,
                              maintainAspectRatio: false,
                              plugins: { legend: { display: false } },
                              scales: {
                                x: { ticks: { color: "#8e93a4" }, grid: { display: false } },
                                y: { ticks: { color: "#8e93a4" }, grid: { color: "rgba(255,255,255,0.05)" } },
                              },
                            }}
                          />
                        )}
                        {chartView === "occupancy" && (
                          <div style={{ maxWidth: 260, height: 245, marginInline: "auto" }}>
                            <Doughnut
                              data={occupancyChartData}
                              options={{
                                responsive: true,
                                maintainAspectRatio: false,
                                plugins: { legend: { position: "bottom", labels: { color: "#fff", boxWidth: 10 } } },
                              }}
                            />
                          </div>
                        )}
                      </div>
                    </section>

                    {/* RIGHT: THEATRE SEAT OCCUPANCY */}
                    <section className="admin-panel" aria-label="Seats sold by theatre">
                      <div style={{ marginBottom: "0.85rem" }}>
                        <h2 style={{ fontSize: "1.05rem", fontWeight: 600 }}>Seats Sold by Theatre</h2>
                        <span style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>
                          Live screen utilization across venues
                        </span>
                      </div>

                      <div style={{ maxWidth: 220, height: 190, marginInline: "auto", width: "100%" }}>
                        <Doughnut
                          data={occupancyChartData}
                          options={{
                            responsive: true,
                            maintainAspectRatio: false,
                            plugins: { legend: { position: "bottom", labels: { color: "#cfd3e0", boxWidth: 10, font: { size: 11 } } } },
                          }}
                        />
                      </div>

                      <div style={{ display: "grid", gap: "0.5rem", marginTop: "0.75rem" }}>
                        {(analytics.theatreOccupancy || []).map((t) => (
                          <div key={t.theatreName} style={{ fontSize: "0.78rem" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                              <span style={{ color: "#e4e6ef" }}>{t.theatreName}</span>
                              <span style={{ color: "var(--text-secondary)" }}>
                                {t.bookedSeats} / {t.totalSeats} ({t.occupancyRate}%)
                              </span>
                            </div>
                            <div style={{ height: 5, borderRadius: 999, background: "rgba(255,255,255,0.08)", overflow: "hidden" }}>
                              <div
                                style={{
                                  width: `${Math.max(3, t.occupancyRate)}%`,
                                  height: "100%",
                                  borderRadius: 999,
                                  background: "linear-gradient(90deg, #e50914, #ff6b5b)",
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>
                  </div>

                  {/* BOTTOM FULL-WIDTH TRANSACTION HISTORY / RECENT BOOKINGS TABLE */}
                  <section className="admin-panel" aria-labelledby="admin-transactions-title">
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: "0.75rem",
                        marginBottom: "0.95rem",
                      }}
                    >
                      <div>
                        <h2 id="admin-transactions-title" style={{ fontSize: "1.05rem", fontWeight: 600 }}>
                          Transaction History
                        </h2>
                        <span style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>
                          Showing {filteredBookings.length} booking records
                        </span>
                      </div>

                      <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", flexWrap: "wrap" }}>
                        {["all", "confirmed", "cancelled"].map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => setStatusFilter(st)}
                            className={`chip-btn ${statusFilter === st ? "is-active" : ""}`}
                            style={{ textTransform: "capitalize", fontSize: "0.76rem", minHeight: 28 }}
                          >
                            {st}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={handleExportReport}
                          aria-label="Download bookings CSV"
                          className="icon-btn"
                          title="Export filtered rows"
                        >
                          <Download size={14} />
                        </button>
                      </div>
                    </div>

                    <div
                      tabIndex={0}
                      role="region"
                      aria-labelledby="admin-transactions-title"
                      className="admin-table-wrap"
                    >
                      <table className="admin-data-table">
                        <thead>
                          <tr>
                            <th scope="col">Date</th>
                            <th scope="col">Booking &amp; Movie</th>
                            <th scope="col">Customer</th>
                            <th scope="col">Theatre &amp; Seats</th>
                            <th scope="col">Amount</th>
                            <th scope="col">Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredBookings.length === 0 ? (
                            <tr>
                              <td colSpan={6} style={{ textAlign: "center", color: "var(--text-secondary)", padding: "1.5rem" }}>
                                No matching bookings found.
                              </td>
                            </tr>
                          ) : (
                            filteredBookings.map((b) => (
                              <tr key={b.bookingId}>
                                <td data-label="Date" style={{ color: "var(--text-secondary)", whiteSpace: "nowrap" }}>
                                  {b.showdate} • {b.showtime}
                                </td>
                                <th scope="row">
                                  <div style={{ fontWeight: 600, color: "#fff" }}>{b.movieName}</div>
                                  <div style={{ fontSize: "0.74rem", color: "var(--text-muted)" }}>{b.bookingId}</div>
                                </th>
                                <td data-label="Customer" style={{ color: "var(--text-secondary)" }}>
                                  {b.userEmail}
                                </td>
                                <td data-label="Theatre & Seats">
                                  <div>{b.theatreName}</div>
                                  <div style={{ fontSize: "0.74rem", color: "var(--text-muted)" }}>
                                    Seats: {(b.ticketsData || []).map((t) => t.seatId).join(", ") || "—"}
                                  </div>
                                </td>
                                <td data-label="Amount" style={{ fontWeight: 700, whiteSpace: "nowrap" }}>
                                  ₹{Number(b.totalAmount).toLocaleString()}
                                </td>
                                <td data-label="Status">
                                  <span
                                    className={`status-chip ${
                                      b.bookingStatus === "confirmed" ? "is-confirmed" : "is-cancelled"
                                    }`}
                                  >
                                    <span aria-hidden="true">•</span> {b.bookingStatus}
                                  </span>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </section>
                </>
              )}

              {/* =================================================
                  MOVIES TAB
                 ================================================= */}
              {tab === "movies" && (
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(310px, 1fr))",
                    gap: "1.25rem",
                    alignItems: "start",
                  }}
                >
                  <section className="admin-panel">
                    <h2 style={{ fontSize: "1.15rem", marginBottom: "1rem", display: "flex", alignItems: "center", gap: 6 }}>
                      <Plus size={18} color="var(--red-primary)" /> Add New Movie
                    </h2>
                    <form onSubmit={handleAddMovie}>
                      <div className="form-field">
                        <label htmlFor="m-name" className="form-label">Movie Title</label>
                        <input
                          id="m-name"
                          className="form-input"
                          value={movieForm.movieName}
                          onChange={(e) => setMovieForm((p) => ({ ...p, movieName: e.target.value }))}
                          required
                        />
                      </div>
                      <div className="form-field">
                        <label htmlFor="m-desc" className="form-label">Description</label>
                        <textarea
                          id="m-desc"
                          rows={3}
                          className="form-textarea"
                          value={movieForm.description}
                          onChange={(e) => setMovieForm((p) => ({ ...p, description: e.target.value }))}
                          required
                        />
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                        <div className="form-field">
                          <label htmlFor="m-genres" className="form-label">Genres</label>
                          <input
                            id="m-genres"
                            className="form-input"
                            value={movieForm.genres}
                            onChange={(e) => setMovieForm((p) => ({ ...p, genres: e.target.value }))}
                            required
                          />
                        </div>
                        <div className="form-field">
                          <label htmlFor="m-lang" className="form-label">Language</label>
                          <input
                            id="m-lang"
                            className="form-input"
                            value={movieForm.language}
                            onChange={(e) => setMovieForm((p) => ({ ...p, language: e.target.value }))}
                            required
                          />
                        </div>
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "0.75rem" }}>
                        <div className="form-field">
                          <label htmlFor="m-date" className="form-label">Release Date</label>
                          <input
                            id="m-date"
                            type="date"
                            className="form-input"
                            value={movieForm.releaseDate}
                            onChange={(e) => setMovieForm((p) => ({ ...p, releaseDate: e.target.value }))}
                            required
                          />
                        </div>
                        <div className="form-field">
                          <label htmlFor="m-run" className="form-label">Runtime (m)</label>
                          <input
                            id="m-run"
                            type="number"
                            className="form-input"
                            value={movieForm.runtime}
                            onChange={(e) => setMovieForm((p) => ({ ...p, runtime: e.target.value }))}
                            required
                          />
                        </div>
                        <div className="form-field">
                          <label htmlFor="m-cert" className="form-label">Rating</label>
                          <AnimatedSelect
                            id="m-cert"
                            ariaLabel="Rating"
                            fullWidth
                            value={movieForm.certification}
                            onChange={(val) => setMovieForm((p) => ({ ...p, certification: val }))}
                            options={["U", "UA", "A"]}
                          />
                        </div>
                      </div>
                      <div className="form-field">
                        <label htmlFor="m-poster" className="form-label">Poster Theme</label>
                        <AnimatedSelect
                          id="m-poster"
                          ariaLabel="Poster Theme"
                          fullWidth
                          value={movieForm.poster}
                          onChange={(val) => setMovieForm((p) => ({ ...p, poster: val }))}
                          options={POSTER_CHOICES.map((p) => ({
                            value: p,
                            label: p.replace("/posters/", "").replace(".jpg", ""),
                          }))}
                        />
                      </div>
                      <button type="submit" className="btn btn-red" style={{ width: "100%" }}>
                        <span>Publish Movie</span>
                      </button>
                    </form>
                  </section>

                  <section style={{ display: "grid", gap: "0.8rem" }}>
                    {filteredMovies.map((m) => (
                      <div
                        key={m.movieId}
                        className="admin-panel"
                        style={{
                          padding: "0.95rem 1.1rem",
                          flexDirection: "row",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: "1rem",
                        }}
                      >
                        <div style={{ display: "flex", gap: "0.85rem", alignItems: "center", minWidth: 0 }}>
                          <img
                            src={m.media?.poster || "/posters/default.jpg"}
                            alt={m.movieName}
                            style={{ width: 50, height: 74, objectFit: "cover", borderRadius: 10, flexShrink: 0 }}
                          />
                          <div style={{ minWidth: 0 }}>
                            <strong style={{ display: "block", color: "#fff" }}>{m.movieName}</strong>
                            <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)", marginTop: 2 }}>
                              {m.language} • {m.runtime}m • {m.genres.join(", ")}
                            </div>
                          </div>
                        </div>
                        <button type="button" className="btn btn-red-outline btn-sm" onClick={() => handleDeleteMovie(m.movieId)}>
                          <Trash2 size={14} /> <span>Delete</span>
                        </button>
                      </div>
                    ))}
                  </section>
                </div>
              )}

              {/* =================================================
                  THEATRES TAB
                 ================================================= */}
              {tab === "theatres" && (
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(310px, 1fr))",
                    gap: "1.25rem",
                    alignItems: "start",
                  }}
                >
                  <section className="admin-panel">
                    <h2 style={{ fontSize: "1.15rem", marginBottom: "1rem" }}>Add Theatre</h2>
                    <form onSubmit={handleAddTheatre}>
                      <div className="form-field">
                        <label htmlFor="t-name" className="form-label">Theatre Name</label>
                        <input
                          id="t-name"
                          className="form-input"
                          value={theatreForm.theatreName}
                          onChange={(e) => setTheatreForm((p) => ({ ...p, theatreName: e.target.value }))}
                          required
                        />
                      </div>
                      <div className="form-field">
                        <label htmlFor="t-loc" className="form-label">Location</label>
                        <input
                          id="t-loc"
                          className="form-input"
                          value={theatreForm.location}
                          onChange={(e) => setTheatreForm((p) => ({ ...p, location: e.target.value }))}
                          required
                        />
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "0.7rem" }}>
                        <div className="form-field">
                          <label htmlFor="p-bal" className="form-label">Balcony ₹</label>
                          <input
                            id="p-bal"
                            type="number"
                            className="form-input"
                            value={theatreForm.balconySeatPrice}
                            onChange={(e) => setTheatreForm((p) => ({ ...p, balconySeatPrice: e.target.value }))}
                          />
                        </div>
                        <div className="form-field">
                          <label htmlFor="p-mid" className="form-label">Middle ₹</label>
                          <input
                            id="p-mid"
                            type="number"
                            className="form-input"
                            value={theatreForm.middleSeatPrice}
                            onChange={(e) => setTheatreForm((p) => ({ ...p, middleSeatPrice: e.target.value }))}
                          />
                        </div>
                        <div className="form-field">
                          <label htmlFor="p-low" className="form-label">Lower ₹</label>
                          <input
                            id="p-low"
                            type="number"
                            className="form-input"
                            value={theatreForm.lowerSeatPrice}
                            onChange={(e) => setTheatreForm((p) => ({ ...p, lowerSeatPrice: e.target.value }))}
                          />
                        </div>
                      </div>
                      <button type="submit" className="btn btn-red" style={{ width: "100%" }}>
                        <span>Create Theatre</span>
                      </button>
                    </form>
                  </section>

                  <section style={{ display: "grid", gap: "0.8rem" }}>
                    {filteredTheatres.map((t) => (
                      <div
                        key={t.theatreId}
                        className="admin-panel"
                        style={{
                          padding: "1.05rem 1.15rem",
                          flexDirection: "row",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: "1rem",
                        }}
                      >
                        <div>
                          <strong style={{ color: "#fff" }}>{t.theatreName}</strong>
                          <div style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>{t.location}</div>
                          <div style={{ fontSize: "0.76rem", color: "var(--text-muted)", marginTop: 4 }}>
                            Balcony ₹{t.balconySeatPrice} • Middle ₹{t.middleSeatPrice} • Lower ₹{t.lowerSeatPrice}
                          </div>
                        </div>
                        <button type="button" className="btn btn-red-outline btn-sm" onClick={() => handleDeleteTheatre(t.theatreId)}>
                          <Trash2 size={14} /> <span>Delete</span>
                        </button>
                      </div>
                    ))}
                  </section>
                </div>
              )}

              {/* =================================================
                  SHOWS TAB
                 ================================================= */}
              {tab === "shows" && (
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(310px, 1fr))",
                    gap: "1.25rem",
                    alignItems: "start",
                  }}
                >
                  <section className="admin-panel">
                    <h2 style={{ fontSize: "1.15rem", marginBottom: "1rem" }}>Schedule Show</h2>
                    <form onSubmit={handleAddShow}>
                      <div className="form-field">
                        <label htmlFor="s-mov" className="form-label">Movie</label>
                        <AnimatedSelect
                          id="s-mov"
                          ariaLabel="Movie"
                          fullWidth
                          value={showForm.movieId}
                          onChange={(val) => setShowForm((p) => ({ ...p, movieId: val }))}
                          options={movies.map((m) => ({ value: m.movieId, label: m.movieName }))}
                        />
                      </div>
                      <div className="form-field">
                        <label htmlFor="s-tht" className="form-label">Theatre</label>
                        <AnimatedSelect
                          id="s-tht"
                          ariaLabel="Theatre"
                          fullWidth
                          value={showForm.theatreId}
                          onChange={(val) => setShowForm((p) => ({ ...p, theatreId: val }))}
                          options={theatres.map((t) => ({ value: t.theatreId, label: t.theatreName }))}
                        />
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                        <div className="form-field">
                          <label htmlFor="s-date" className="form-label">Date</label>
                          <input
                            id="s-date"
                            type="date"
                            className="form-input"
                            value={showForm.showdate}
                            onChange={(e) => setShowForm((p) => ({ ...p, showdate: e.target.value }))}
                            required
                          />
                        </div>
                        <div className="form-field">
                          <label htmlFor="s-time" className="form-label">Showtime</label>
                          <input
                            id="s-time"
                            type="time"
                            className="form-input"
                            value={showForm.showtime}
                            onChange={(e) => setShowForm((p) => ({ ...p, showtime: e.target.value }))}
                            required
                          />
                        </div>
                      </div>
                      <button type="submit" className="btn btn-red" style={{ width: "100%" }}>
                        <span>Publish Showtime</span>
                      </button>
                    </form>
                  </section>

                  <section style={{ display: "grid", gap: "0.75rem", maxHeight: 540, overflowY: "auto" }}>
                    {filteredShows.map((s) => (
                      <div
                        key={s.showId}
                        className="admin-panel"
                        style={{
                          padding: "0.95rem 1.1rem",
                          flexDirection: "row",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: "1rem",
                        }}
                      >
                        <div>
                          <strong style={{ color: "#fff" }}>{s.movieName}</strong>
                          <div style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>
                            {s.theatreName} • {s.showdate} at {s.showtime}
                          </div>
                          <span className="pill" style={{ marginTop: 6 }}>
                            {s.availableCount} / {s.totalSeats} seats open
                          </span>
                        </div>
                        <button type="button" className="btn btn-red-outline btn-sm" onClick={() => handleDeleteShow(s.showId)}>
                          <Trash2 size={14} /> <span>Remove</span>
                        </button>
                      </div>
                    ))}
                  </section>
                </div>
              )}

              {/* =================================================
                  BOOKINGS LEDGER TAB
                 ================================================= */}
              {tab === "bookings" && (
                <section className="admin-panel" aria-labelledby="admin-bookings-tab-heading">
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "0.75rem",
                      marginBottom: "1rem",
                    }}
                  >
                    <h2 id="admin-bookings-tab-heading" style={{ fontSize: "1.1rem" }}>
                      All Box-Office Bookings ({filteredBookings.length})
                    </h2>
                    <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                      {["all", "confirmed", "cancelled"].map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setStatusFilter(st)}
                          className={`chip-btn ${statusFilter === st ? "is-active" : ""}`}
                          style={{ textTransform: "capitalize" }}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div tabIndex={0} role="region" aria-labelledby="admin-bookings-tab-heading" className="admin-table-wrap">
                    <table className="admin-data-table">
                      <thead>
                        <tr>
                          <th scope="col">Date</th>
                          <th scope="col">Booking &amp; Movie</th>
                          <th scope="col">Customer</th>
                          <th scope="col">Theatre &amp; Seats</th>
                          <th scope="col">Amount</th>
                          <th scope="col">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredBookings.map((b) => (
                          <tr key={b.bookingId}>
                            <td data-label="Date" style={{ color: "var(--text-secondary)", whiteSpace: "nowrap" }}>
                              {b.showdate} • {b.showtime}
                            </td>
                            <th scope="row">
                              <div style={{ color: "#fff" }}>{b.movieName}</div>
                              <div style={{ fontSize: "0.74rem", color: "var(--text-muted)" }}>{b.bookingId}</div>
                            </th>
                            <td data-label="Customer" style={{ color: "var(--text-secondary)" }}>
                              {b.userEmail}
                            </td>
                            <td data-label="Theatre & Seats">
                              <div>{b.theatreName}</div>
                              <div style={{ fontSize: "0.74rem", color: "var(--text-muted)" }}>
                                {(b.ticketsData || []).map((t) => t.seatId).join(", ")}
                              </div>
                            </td>
                            <td data-label="Amount" style={{ fontWeight: 700 }}>
                              ₹{Number(b.totalAmount).toLocaleString()}
                            </td>
                            <td data-label="Status">
                              <span
                                className={`status-chip ${
                                  b.bookingStatus === "confirmed" ? "is-confirmed" : "is-cancelled"
                                }`}
                              >
                                <span aria-hidden="true">•</span> {b.bookingStatus}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              {/* =================================================
                  REVIEWS MODERATION TAB
                 ================================================= */}
              {tab === "reviews" && (
                <section style={{ display: "grid", gap: "0.85rem" }}>
                  {filteredReviews.length === 0 ? (
                    <div className="admin-panel" style={{ textAlign: "center", color: "var(--text-secondary)" }}>
                      No matching reviews found.
                    </div>
                  ) : (
                    filteredReviews.map((r) => (
                      <div
                        key={r.id}
                        className="admin-panel"
                        style={{
                          padding: "1.05rem 1.2rem",
                          flexDirection: "row",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: "1rem",
                        }}
                      >
                        <div>
                          <strong style={{ color: "#fff" }}>{r.movieName}</strong> —{" "}
                          <span style={{ color: "var(--text-secondary)" }}>
                            {r.username} ({r.rating}/5)
                          </span>
                          <p style={{ margin: "0.35rem 0 0", color: "#d4d7e3", fontSize: "0.9rem" }}>{r.comment}</p>
                        </div>
                        <button type="button" className="btn btn-red-outline btn-sm" onClick={() => handleDeleteReview(r.id)}>
                          <Trash2 size={14} /> <span>Remove</span>
                        </button>
                      </div>
                    ))
                  )}
                </section>
              )}
            </div>
          </main>
        </div>
      </div>
    </PageTransition>
  );
}
