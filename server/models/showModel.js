const { v4: uuidv4 } = require("uuid");
const { getDb } = require("../config/db");

/**
 * Generates initial seat map from a theatre's tier configuration.
 * Tiers: balcony (rows A..), middle (next rows..), lower (final rows..).
 */
function generateTicketsFromTheatre(theatre) {
  const tiers = [
    { key: "balcony", cfg: theatre.balconySeats, price: theatre.balconySeatPrice },
    { key: "middle", cfg: theatre.middleSeats, price: theatre.middleSeatPrice },
    { key: "lower", cfg: theatre.lowerSeats, price: theatre.lowerSeatPrice },
  ];

  const tickets = {};
  let rowAscii = 65; // 'A'

  for (const tier of tiers) {
    const rows = Number(tier.cfg?.rows || 2);
    const cols = Number(tier.cfg?.cols || 10);
    for (let r = 0; r < rows; r++) {
      const rowLetter = String.fromCharCode(rowAscii++);
      for (let c = 1; c <= cols; c++) {
        const seatId = `${rowLetter}${c}`;
        tickets[seatId] = {
          seatId,
          row: rowLetter,
          number: c,
          tier: tier.key,
          price: tier.price,
          status: "available",
          lockedBy: null,
          lockExpiresAt: null,
          bookingId: null,
        };
      }
    }
  }
  return tickets;
}

function deserializeShow(row) {
  if (!row) return null;
  return {
    ...row,
    tickets: JSON.parse(row.tickets),
  };
}

const showModel = {
  generateTicketsFromTheatre,

  findAll() {
    const db = getDb();
    return db.prepare(`
      SELECT s.*, m.movieName, m.media, m.runtime, m.certification, m.language, t.location,
        t.balconySeatPrice, t.middleSeatPrice, t.lowerSeatPrice
      FROM shows s
      JOIN movies m ON s.movieId = m.movieId
      JOIN theatres t ON s.theatreId = t.theatreId
      ORDER BY s.showdate ASC, s.showtime ASC
    `).all().map((row) => ({
      ...deserializeShow(row),
      media: JSON.parse(row.media),
    }));
  },

  findByMovieId(movieId) {
    const db = getDb();
    return db.prepare(`
      SELECT s.*, t.location, t.balconySeatPrice, t.middleSeatPrice, t.lowerSeatPrice
      FROM shows s
      JOIN theatres t ON s.theatreId = t.theatreId
      WHERE s.movieId = ?
      ORDER BY s.showdate ASC, s.showtime ASC
    `).all(movieId).map(deserializeShow);
  },

  findById(showId) {
    const db = getDb();
    const row = db.prepare(`
      SELECT s.*, m.movieName, m.media, m.runtime, m.certification, m.language, t.location,
        t.balconySeatPrice, t.middleSeatPrice, t.lowerSeatPrice
      FROM shows s
      JOIN movies m ON s.movieId = m.movieId
      JOIN theatres t ON s.theatreId = t.theatreId
      WHERE s.showId = ?
    `).get(showId);
    if (!row) return null;
    return {
      ...deserializeShow(row),
      media: JSON.parse(row.media),
    };
  },

  create({ adminEmail, movieId, theatre, showdate, showtime, prefilledTickets }) {
    const db = getDb();
    const showId = `shw_${uuidv4().slice(0, 8)}`;
    const createdAt = new Date().toISOString();
    const tickets = prefilledTickets || generateTicketsFromTheatre(theatre);
    db.prepare(`
      INSERT INTO shows (showId, adminEmail, movieId, theatreId, theatreName, showdate, showtime, tickets, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      showId,
      adminEmail,
      movieId,
      theatre.theatreId,
      theatre.theatreName,
      showdate,
      showtime,
      JSON.stringify(tickets),
      createdAt
    );
    return this.findById(showId);
  },

  saveTickets(showId, tickets) {
    const db = getDb();
    db.prepare("UPDATE shows SET tickets = ? WHERE showId = ?").run(JSON.stringify(tickets), showId);
    return this.findById(showId);
  },

  delete(showId) {
    const db = getDb();
    const res = db.prepare("DELETE FROM shows WHERE showId = ?").run(showId);
    return res.changes > 0;
  },

  count() {
    const db = getDb();
    return db.prepare("SELECT COUNT(*) AS count FROM shows").get().count;
  },
};

module.exports = showModel;

