import React, { useEffect, useMemo, useState, useCallback } from "react";
import { Search, Ticket, Info, SlidersHorizontal, ChevronLeft, ChevronRight, RotateCcw } from "../components/AnimatedIcons";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { toast } from "react-toastify";
import PageTransition from "../components/PageTransition";
import MovieCard from "../components/MovieCard";
import Loader from "../components/Loader";
import AnimatedSelect from "../components/AnimatedSelect";
import api from "../utils/api";
import { useAuth } from "../context/AuthContext";
import { useViewNavigate } from "../utils/useViewNavigate";

const GENRES = ["All", "Action", "Sci-Fi", "Thriller", "Drama", "Mystery", "Horror", "Adventure", "Animation"];
const HERO_INTERVAL_MS = 5500;

const HERO_BANNERS = {
  mov_neon_ronin: "/banners/neon-ronin-banner.jpg",
  mov_iron_monsoon: "/banners/iron-monsoon-banner.jpg",
  mov_velvet_noir: "/banners/velvet-noir-banner.jpg",
  mov_crimson_eclipse: "/banners/crimson-eclipse-banner.jpg",
};

const heroSwipeVariants = {
  enter: ({ dir, reduced }) => ({
    x: reduced ? 0 : dir >= 0 ? 72 : -72,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: ({ dir, reduced }) => ({
    x: reduced ? 0 : dir >= 0 ? -72 : 72,
    opacity: 0,
  }),
};

export default function Landing() {
  const { user, isAdmin } = useAuth();
  const viewNavigate = useViewNavigate();
  const prefersReduced = useReducedMotion();

  const [movies, setMovies] = useState([]);
  const [favoriteIds, setFavoriteIds] = useState(new Set());
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [selectedGenres, setSelectedGenres] = useState([]);
  const [language, setLanguage] = useState("All");
  const [sort, setSort] = useState("newest");

  const hasActiveFilters = Boolean(
    search.trim() || selectedGenres.length > 0 || language !== "All" || sort !== "newest"
  );

  const toggleGenre = (g) => {
    if (g === "All") {
      setSelectedGenres([]);
      return;
    }
    setSelectedGenres((prev) =>
      prev.includes(g) ? prev.filter((item) => item !== g) : [...prev, g]
    );
  };

  const resetFilters = () => {
    setSearch("");
    setSelectedGenres([]);
    setLanguage("All");
    setSort("newest");
  };

  const [heroIdx, setHeroIdx] = useState(0);
  const [swipeDir, setSwipeDir] = useState(1);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get("/movie")
      .then((res) => {
        if (active) setMovies(res.data?.movies || []);
      })
      .catch(() => toast.error("Could not load movies."))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!user || isAdmin) {
      setFavoriteIds(new Set());
      return;
    }
    api
      .get("/favorite")
      .then((res) => {
        setFavoriteIds(new Set((res.data?.favorites || []).map((f) => f.movieId)));
      })
      .catch(() => {});
  }, [user, isAdmin]);

  const featuredMovies = useMemo(() => {
    const feat = movies.filter((m) => m.featured);
    return feat.length > 0 ? feat : movies.slice(0, 3);
  }, [movies]);

  const goToHero = useCallback(
    (nextIdx, dir) => {
      if (featuredMovies.length <= 1) return;
      const total = featuredMovies.length;
      const wrapped = ((nextIdx % total) + total) % total;
      setSwipeDir(dir);
      setHeroIdx(wrapped);
    },
    [featuredMovies.length]
  );

  useEffect(() => {
    if (featuredMovies.length <= 1) return;
    const timer = setTimeout(() => {
      goToHero(heroIdx + 1, 1);
    }, HERO_INTERVAL_MS);
    return () => clearTimeout(timer);
  }, [heroIdx, featuredMovies.length, goToHero]);

  const languages = useMemo(() => {
    const langs = Array.from(new Set(movies.map((m) => m.language).filter(Boolean)));
    return ["All", ...langs];
  }, [movies]);

  const filteredMovies = useMemo(() => {
    let list = [...movies];
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (m) =>
          m.movieName.toLowerCase().includes(q) ||
          m.description.toLowerCase().includes(q) ||
          m.genres.some((g) => g.toLowerCase().includes(q)) ||
          m.cast.some((c) => c.toLowerCase().includes(q))
      );
    }
    if (selectedGenres.length > 0) {
      list = list.filter((m) =>
        m.genres.some((mg) => selectedGenres.some((sg) => mg.toLowerCase() === sg.toLowerCase()))
      );
    }
    if (language !== "All") {
      list = list.filter((m) => m.language === language);
    }
    if (sort === "rating") {
      list.sort((a, b) => (b.avgRating || 0) - (a.avgRating || 0));
    } else if (sort === "title") {
      list.sort((a, b) => a.movieName.localeCompare(b.movieName));
    } else {
      list.sort((a, b) => new Date(b.releaseDate) - new Date(a.releaseDate));
    }
    return list;
  }, [movies, search, selectedGenres, language, sort]);

  const handleToggleFavorite = async (movieId) => {
    if (!user) {
      toast.info("Sign in to save movies to your watchlist.");
      viewNavigate("/login");
      return;
    }
    try {
      const res = await api.post("/favorite/toggle", { movieId });
      setFavoriteIds((prev) => {
        const next = new Set(prev);
        if (res.data.favorited) next.add(movieId);
        else next.delete(movieId);
        return next;
      });
      toast.success(res.data.message);
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not update watchlist.");
    }
  };

  if (loading) return <Loader />;

  const activeHero = featuredMovies[heroIdx % Math.max(1, featuredMovies.length)];
  const activeHeroBanner =
    activeHero && (HERO_BANNERS[activeHero.movieId] || activeHero.media?.backdrop || activeHero.media?.poster);

  return (
    <PageTransition>
      <main className="container" style={{ paddingTop: "1.25rem" }}>
        {/* Cinematic Featured Hero */}
        {activeHero && (
          <section aria-label="Featured Premiere" style={{ marginBottom: "2.5rem" }}>
            {/* Banner stage ONLY (keeps cycling controls cleanly below) */}
            <div
              style={{
                position: "relative",
                minHeight: "clamp(320px, 46vh, 660px)",
                padding: "clamp(1.5rem, 4vw, 4.25rem) clamp(1.25rem, 4vw, 3.5rem)",
                borderRadius: "clamp(18px, 2vw, 32px)",
                overflow: "hidden",
                display: "flex",
                alignItems: "center",
                background: "#050508",
              }}
            >
              {/* Smooth Crossfading Widescreen Banner Background */}
              <div aria-hidden="true" style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none" }}>
                <AnimatePresence mode="sync">
                  <motion.img
                    key={`banner-${activeHero.movieId}`}
                    src={activeHeroBanner}
                    alt=""
                    initial={prefersReduced ? { opacity: 0.72 } : { opacity: 0, scale: 1.05 }}
                    animate={{ opacity: 0.78, scale: 1 }}
                    exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.99 }}
                    transition={{ duration: prefersReduced ? 0.1 : 0.85, ease: [0.22, 1, 0.36, 1] }}
                    style={{
                      position: "absolute",
                      inset: 0,
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      objectPosition: "center",
                    }}
                  />
                </AnimatePresence>

                {/* Directional contrast scrim + crimson depth (dark left for copy, open artwork right) */}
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

              <div style={{ position: "relative", zIndex: 1, width: "100%" }}>
                <AnimatePresence mode="wait" custom={{ dir: swipeDir, reduced: prefersReduced }}>
                  <motion.div
                    key={activeHero.movieId}
                    custom={{ dir: swipeDir, reduced: prefersReduced }}
                    variants={heroSwipeVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: prefersReduced ? 0.1 : 0.36, ease: [0.22, 1, 0.36, 1] }}
                    drag={featuredMovies.length > 1 && !prefersReduced ? "x" : false}
                    dragConstraints={{ left: 0, right: 0 }}
                    dragElastic={0.16}
                    onDragEnd={(_e, info) => {
                      if (info.offset.x < -50) goToHero(heroIdx + 1, 1);
                      else if (info.offset.x > 50) goToHero(heroIdx - 1, -1);
                    }}
                    style={{
                      maxWidth: 590,
                      cursor: featuredMovies.length > 1 ? "grab" : "default",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "0.65rem", marginBottom: "0.95rem", flexWrap: "wrap" }}>
                      <span className="eyebrow-label">
                        FEATURED PREMIERE
                      </span>
                      <span className="meta-tag">{activeHero.certification}</span>
                      <span className="meta-tag">{activeHero.language}</span>
                    </div>

                    <h1
                      tabIndex={-1}
                      style={{
                        fontSize: "clamp(1.85rem, 4vw, 4.1rem)",
                        fontWeight: 700,
                        lineHeight: 1.05,
                        marginBottom: "0.9rem",
                      }}
                    >
                      {activeHero.movieName}
                    </h1>

                    <p
                      style={{
                        color: "rgba(226, 229, 240, 0.86)",
                        fontSize: "clamp(0.95rem, 1.15vw, 1.25rem)",
                        lineHeight: 1.65,
                        maxWidth: "min(620px, 100%)",
                        marginBottom: "1.6rem",
                      }}
                    >
                      {activeHero.description}
                    </p>

                    <div style={{ display: "flex", flexWrap: "wrap", gap: "0.85rem", alignItems: "center" }}>
                      {!isAdmin ? (
                        <button
                          type="button"
                          className="btn btn-red btn-lg"
                          onClick={() => viewNavigate(`/shows/${activeHero.movieId}`, { movieId: activeHero.movieId })}
                        >
                          <Ticket size={18} /> Book Tickets
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-red btn-lg"
                          onClick={() => viewNavigate("/admin/add-show")}
                        >
                          <Ticket size={18} /> Manage Showtimes
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-white btn-lg"
                        onClick={() => viewNavigate(`/movies/${activeHero.movieId}`, { movieId: activeHero.movieId })}
                      >
                        <Info size={18} /> Movie Details
                      </button>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>

            {/* Bar-Filling Progress & Swipe Navigation Controls (cleanly outside banner) */}
            {featuredMovies.length > 1 && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "1rem",
                  marginTop: "1.15rem",
                  paddingInline: "0.25rem",
                  flexWrap: "wrap",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }} role="group" aria-label="Featured movies progress">
                  {featuredMovies.map((m, idx) => {
                    const isActive = idx === heroIdx;
                    return (
                      <button
                        key={m.movieId}
                        type="button"
                        onClick={() => goToHero(idx, idx >= heroIdx ? 1 : -1)}
                        aria-label={`Show featured movie ${m.movieName}`}
                        aria-current={isActive ? "true" : undefined}
                        style={{
                          position: "relative",
                          width: isActive ? 72 : 34,
                          height: 6,
                          padding: 0,
                          borderRadius: 999,
                          border: "none",
                          background: "rgba(255, 255, 255, 0.18)",
                          overflow: "hidden",
                          cursor: "pointer",
                          transition: "width 260ms var(--ease-spring), background-color 180ms ease",
                        }}
                      >
                        {isActive && (
                          <motion.span
                            key={`fill-${heroIdx}`}
                            initial={{ scaleX: 0 }}
                            animate={{ scaleX: 1 }}
                            transition={{
                              duration: HERO_INTERVAL_MS / 1000,
                              ease: "linear",
                            }}
                            style={{
                              position: "absolute",
                              inset: 0,
                              transformOrigin: "left center",
                              background: "var(--red-primary)",
                              borderRadius: 999,
                              display: "block",
                            }}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => goToHero(heroIdx - 1, -1)}
                    aria-label="Previous featured movie"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => goToHero(heroIdx + 1, 1)}
                    aria-label="Next featured movie"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </section>
        )}

        {/* Search & Filter Bar */}
        <section aria-label="Search and filter movies" style={{ marginBottom: "2rem" }}>
          <div
            style={{
              padding: "0.25rem 0",
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "0.9rem",
            }}
          >
            <search style={{ flex: "1 1 280px" }}>
              <form
                onSubmit={(e) => e.preventDefault()}
                className={`search-orbit-wrap ${search.trim() ? "is-searching" : ""}`}
              >
                <span className="search-orbit-ring" aria-hidden="true" />
                <Search
                  size={18}
                  style={{ position: "absolute", left: 14, color: search.trim() ? "#ff4d57" : "var(--text-muted)", pointerEvents: "none", zIndex: 1, transition: "color 180ms ease" }}
                />
                <input
                  type="search"
                  className="form-input"
                  style={{ paddingLeft: "2.65rem", background: "rgba(255, 255, 255, 0.03)", position: "relative", zIndex: 1 }}
                  placeholder="Search movies, genres, or cast..."
                  aria-label="Search movies, genres, or cast"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </form>
            </search>

            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.75rem" }}>
              <div style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                <SlidersHorizontal size={15} />
                <AnimatedSelect
                  ariaLabel="Filter by language"
                  value={language}
                  onChange={setLanguage}
                  minWidth={172}
                  options={languages.map((l) => ({
                    value: l,
                    label: l === "All" ? "All Languages" : l,
                  }))}
                />
              </div>

              <AnimatedSelect
                ariaLabel="Sort movies"
                value={sort}
                onChange={setSort}
                minWidth={172}
                options={[
                  { value: "newest", label: "Latest Releases" },
                  { value: "rating", label: "Top Rated" },
                  { value: "title", label: "A – Z" },
                ]}
              />
            </div>
          </div>

          {/* Multi-Genre Filter Pills & Reset Control */}
          <div
            role="group"
            aria-label="Genre filter"
            style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.45rem", marginTop: "0.95rem" }}
          >
            {GENRES.map((g) => {
              const active = g === "All" ? selectedGenres.length === 0 : selectedGenres.includes(g);
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => toggleGenre(g)}
                  className={`chip-btn ${active ? "is-active" : ""}`}
                  aria-pressed={active}
                >
                  {g}
                </button>
              );
            })}

            {hasActiveFilters && (
              <button
                type="button"
                className="chip-btn is-reset"
                onClick={resetFilters}
                aria-label="Reset all filters"
              >
                <RotateCcw size={13} />
                <span>Reset Filters</span>
              </button>
            )}
          </div>
        </section>

          {/* Movies Grid */}
        <section aria-label="Now Showing Movies">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "baseline",
              marginBottom: "1.25rem",
            }}
          >
            <h2 style={{ fontSize: "1.55rem", fontWeight: 700 }}>
              Now Showing <span style={{ color: "var(--text-muted)", fontSize: "1rem", fontWeight: 500 }}>({filteredMovies.length})</span>
            </h2>
          </div>

          <p role="status" className="visually-hidden">
            Showing {filteredMovies.length} {filteredMovies.length === 1 ? "movie" : "movies"}
          </p>

          {filteredMovies.length === 0 ? (
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: prefersReduced ? 0.05 : 0.24 }}
              className="surface-card"
              style={{ padding: "3rem", textAlign: "center" }}
            >
              <p style={{ color: "var(--text-secondary)", marginBottom: "1rem" }}>
                No movies matched your current filters.
              </p>
              <button
                type="button"
                className="btn btn-white"
                onClick={resetFilters}
              >
                Reset Filters
              </button>
            </motion.div>
          ) : (
            <motion.div
              layout={!prefersReduced}
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(min(230px, 100%), 1fr))",
                gap: "1.35rem",
              }}
            >
              <AnimatePresence mode="popLayout">
                {filteredMovies.map((movie) => (
                  <motion.div
                    key={movie.movieId}
                    layout={!prefersReduced}
                    initial={prefersReduced ? false : { opacity: 0, scale: 0.92, y: 14 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.9, y: -10 }}
                    transition={{
                      layout: { duration: 0.34, ease: [0.22, 1, 0.36, 1] },
                      opacity: { duration: 0.22 },
                      scale: { duration: 0.26, ease: [0.22, 1, 0.36, 1] },
                    }}
                    style={{ height: "100%" }}
                  >
                    <MovieCard
                      movie={movie}
                      isFavorite={favoriteIds.has(movie.movieId)}
                      onToggleFavorite={!isAdmin ? handleToggleFavorite : undefined}
                    />
                  </motion.div>
                ))}
              </AnimatePresence>
            </motion.div>
          )}
        </section>
      </main>
    </PageTransition>
  );
}

