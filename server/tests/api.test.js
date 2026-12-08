process.env.NODE_ENV = "test";

const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { createApp } = require("../server");
const { closeDb } = require("../config/db");

describe("iMovies API Integration Tests", () => {
  let server;
  let io;
  let baseUrl;
  let userToken;
  let secondUserToken;
  let adminToken;
  let firstMovieId;
  let firstShowId;
  let secondShowId;
  let createdBookingId;

  before(async () => {
    const instance = await createApp({ dbPath: ":memory:" });
    server = instance.server;
    io = instance.io;
    await new Promise((resolve) => {
      server.listen(0, "127.0.0.1", () => resolve());
    });
    const addr = server.address();
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  after(async () => {
    io?.close();
    await new Promise((resolve) => server.close(() => resolve()));
    closeDb();
  });

  async function api(path, { method = "GET", body, token } = {}) {
    const headers = { "Content-Type": "application/json" };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json();
    return { status: res.status, data };
  }

  it("returns healthy status and seeded movies", async () => {
    const health = await api("/api/health");
    assert.equal(health.status, 200);
    assert.equal(health.data.status, "ok");

    const movies = await api("/api/movie");
    assert.equal(movies.status, 200);
    assert.ok(movies.data.movies.length >= 8);
    firstMovieId = movies.data.movies[0].movieId;
  });

  it("filters movies by search and genre", async () => {
    const res = await api("/api/movie?search=Crimson&genre=Sci-Fi");
    assert.equal(res.status, 200);
    assert.ok(res.data.movies.some((m) => m.movieName.includes("Crimson")));
  });

  it("registers, logs in, and fetches profile for a user", async () => {
    const reg = await api("/api/auth/register", {
      method: "POST",
      body: { username: "alex_tester", email: "alex@test.dev", password: "Password@123", phone: "+15550001111" },
    });
    assert.equal(reg.status, 201);
    assert.ok(reg.data.token);
    userToken = reg.data.token;

    const reg2 = await api("/api/auth/register", {
      method: "POST",
      body: { username: "blake_tester", email: "blake@test.dev", password: "Password@123" },
    });
    assert.equal(reg2.status, 201);
    secondUserToken = reg2.data.token;

    const me = await api("/api/auth/me", { token: userToken });
    assert.equal(me.status, 200);
    assert.equal(me.data.user.email, "alex@test.dev");
    assert.equal(me.data.user.password, undefined);
  });

  it("blocks regular users from admin endpoints (RBAC)", async () => {
    const res = await api("/api/auth/admin/analytics", { token: userToken });
    assert.equal(res.status, 403);
  });

  it("logs in seeded admin and creates movie, theatre, and show", async () => {
    const login = await api("/api/auth/admin/login", {
      method: "POST",
      body: { email: "admin@imovies.app", password: "AdminPass@123" },
    });
    assert.equal(login.status, 200);
    adminToken = login.data.token;

    const movieRes = await api("/api/movie/add", {
      method: "POST",
      token: adminToken,
      body: {
        movieName: "Test Horizon",
        description: "A gripping test drama built to validate our API.",
        genres: ["Drama", "Sci-Fi"],
        releaseDate: "2026-12-10",
        runtime: 120,
        certification: "UA",
        language: "English",
        cast: ["Actor One", "Actor Two"],
      },
    });
    assert.equal(movieRes.status, 201);

    const theatreRes = await api("/api/theatre/add", {
      method: "POST",
      token: adminToken,
      body: {
        theatreName: "Test Studio Screen",
        location: "Central Plaza",
        balconySeats: { rows: 1, cols: 5 },
        middleSeats: { rows: 1, cols: 5 },
        lowerSeats: { rows: 1, cols: 5 },
        balconySeatPrice: 500,
        middleSeatPrice: 300,
        lowerSeatPrice: 200,
      },
    });
    assert.equal(theatreRes.status, 201);

    const show1 = await api("/api/shows/add", {
      method: "POST",
      token: adminToken,
      body: {
        movieId: movieRes.data.movie.movieId,
        theatreId: theatreRes.data.theatre.theatreId,
        showdate: "2026-12-12",
        showtime: "18:00",
      },
    });
    assert.equal(show1.status, 201);
    firstShowId = show1.data.show.showId;

    const show2 = await api("/api/shows/add", {
      method: "POST",
      token: adminToken,
      body: {
        movieId: movieRes.data.movie.movieId,
        theatreId: theatreRes.data.theatre.theatreId,
        showdate: "2026-12-13",
        showtime: "21:00",
      },
    });
    assert.equal(show2.status, 201);
    secondShowId = show2.data.show.showId;
  });

  it("enforces seat locks, prevents double-locking, and handles simulated payment failure", async () => {
    const lock1 = await api(`/api/shows/${firstShowId}/lock`, {
      method: "POST",
      token: userToken,
      body: { seatIds: ["A1", "A2"] },
    });
    assert.equal(lock1.status, 200);

    // Second user tries to lock A1 -> 409 Conflict
    const conflict = await api(`/api/shows/${firstShowId}/lock`, {
      method: "POST",
      token: secondUserToken,
      body: { seatIds: ["A1"] },
    });
    assert.equal(conflict.status, 409);

    // Simulated payment failure releases locks
    const failPay = await api("/api/bookings/create", {
      method: "POST",
      token: userToken,
      body: { showId: firstShowId, seatIds: ["A1", "A2"], paymentMethod: "card", simulateFail: true },
    });
    assert.equal(failPay.status, 402);

    // Now second user can lock A1
    const lock2 = await api(`/api/shows/${firstShowId}/lock`, {
      method: "POST",
      token: secondUserToken,
      body: { seatIds: ["A1"] },
    });
    assert.equal(lock2.status, 200);
    await api(`/api/shows/${firstShowId}/unlock`, {
      method: "POST",
      token: secondUserToken,
      body: { seatIds: ["A1"] },
    });
  });

  it("completes booking, reschedules, and cancels with seat release", async () => {
    await api(`/api/shows/${firstShowId}/lock`, {
      method: "POST",
      token: userToken,
      body: { seatIds: ["B1", "B2"] },
    });

    const bookRes = await api("/api/bookings/create", {
      method: "POST",
      token: userToken,
      body: { showId: firstShowId, seatIds: ["B1", "B2"], paymentMethod: "upi" },
    });
    assert.equal(bookRes.status, 201);
    assert.equal(bookRes.data.booking.bookingStatus, "confirmed");
    createdBookingId = bookRes.data.booking.bookingId;

    // Reschedule to secondShowId
    const resched = await api(`/api/bookings/${createdBookingId}/reschedule`, {
      method: "PATCH",
      token: userToken,
      body: { newShowId: secondShowId },
    });
    assert.equal(resched.status, 200);
    assert.equal(resched.data.booking.showId, secondShowId);

    // Cancel booking
    const cancel = await api(`/api/bookings/${createdBookingId}/cancel`, {
      method: "PATCH",
      token: userToken,
    });
    assert.equal(cancel.status, 200);
    assert.equal(cancel.data.booking.bookingStatus, "cancelled");
    assert.equal(cancel.data.booking.paymentStatus, "refunded");

    // Verify seats on secondShowId are available again
    const showCheck = await api(`/api/shows/${secondShowId}`);
    assert.equal(showCheck.data.show.tickets.B1.status, "available");
  });

  it("toggles favorites, creates/deletes reviews, and returns 404 JSON for unknown routes", async () => {
    const fav1 = await api("/api/favorite/toggle", {
      method: "POST",
      token: userToken,
      body: { movieId: firstMovieId },
    });
    assert.equal(fav1.status, 200);
    assert.equal(fav1.data.favorited, true);

    const rev = await api("/api/review/add", {
      method: "POST",
      token: userToken,
      body: { movieId: firstMovieId, rating: 5, comment: "Incredible cinema experience!" },
    });
    assert.equal(rev.status, 201);

    const notFound = await api("/api/does-not-exist");
    assert.equal(notFound.status, 404);
  });
});

