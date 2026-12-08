const { v4: uuidv4 } = require("uuid");
const { getDb } = require("../config/db");

function deserializeBooking(row) {
  if (!row) return null;
  return {
    ...row,
    ticketsData: JSON.parse(row.ticketsData),
  };
}

const bookingModel = {
  findByUserEmail(userEmail) {
    const db = getDb();
    return db.prepare(`
      SELECT b.*, m.media
      FROM bookings b
      LEFT JOIN movies m ON b.movieId = m.movieId
      WHERE LOWER(b.userEmail) = LOWER(?)
      ORDER BY b.createdAt DESC
    `).all(userEmail).map((row) => ({
      ...deserializeBooking(row),
      media: row.media ? JSON.parse(row.media) : null,
    }));
  },

  findAll() {
    const db = getDb();
    return db.prepare("SELECT * FROM bookings ORDER BY createdAt DESC").all().map(deserializeBooking);
  },

  findById(bookingId) {
    const db = getDb();
    const row = db.prepare(`
      SELECT b.*, m.media
      FROM bookings b
      LEFT JOIN movies m ON b.movieId = m.movieId
      WHERE b.bookingId = ?
    `).get(bookingId);
    if (!row) return null;
    return {
      ...deserializeBooking(row),
      media: row.media ? JSON.parse(row.media) : null,
    };
  },

  create(data) {
    const db = getDb();
    const bookingId = data.bookingId || `IMV-${uuidv4().slice(0, 8).toUpperCase()}`;
    const createdAt = new Date().toISOString();
    db.prepare(`
      INSERT INTO bookings (
        bookingId, userId, userEmail, showId, movieId, movieName,
        theatreName, showdate, showtime, ticketsData,
        subtotal, convenienceFee, totalAmount, paymentMethod,
        paymentStatus, bookingStatus, createdAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      bookingId,
      data.userId,
      data.userEmail.toLowerCase(),
      data.showId,
      data.movieId,
      data.movieName,
      data.theatreName,
      data.showdate,
      data.showtime,
      JSON.stringify(data.ticketsData),
      Number(data.subtotal),
      Number(data.convenienceFee),
      Number(data.totalAmount),
      data.paymentMethod,
      data.paymentStatus,
      data.bookingStatus,
      createdAt
    );
    return this.findById(bookingId);
  },

  updateStatus(bookingId, { paymentStatus, bookingStatus, showId, showdate, showtime, theatreName, ticketsData }) {
    const existing = this.findById(bookingId);
    if (!existing) return null;
    const db = getDb();
    db.prepare(`
      UPDATE bookings SET
        paymentStatus = COALESCE(?, paymentStatus),
        bookingStatus = COALESCE(?, bookingStatus),
        showId = COALESCE(?, showId),
        showdate = COALESCE(?, showdate),
        showtime = COALESCE(?, showtime),
        theatreName = COALESCE(?, theatreName),
        ticketsData = COALESCE(?, ticketsData)
      WHERE bookingId = ?
    `).run(
      paymentStatus ?? null,
      bookingStatus ?? null,
      showId ?? null,
      showdate ?? null,
      showtime ?? null,
      theatreName ?? null,
      ticketsData ? JSON.stringify(ticketsData) : null,
      bookingId
    );
    return this.findById(bookingId);
  },
};

module.exports = bookingModel;

