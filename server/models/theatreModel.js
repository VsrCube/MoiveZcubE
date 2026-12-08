const { v4: uuidv4 } = require("uuid");
const { getDb } = require("../config/db");

function deserializeTheatre(row) {
  if (!row) return null;
  return {
    ...row,
    balconySeats: JSON.parse(row.balconySeats),
    middleSeats: JSON.parse(row.middleSeats),
    lowerSeats: JSON.parse(row.lowerSeats),
  };
}

const theatreModel = {
  findAll() {
    const db = getDb();
    return db.prepare("SELECT * FROM theatres ORDER BY createdAt DESC").all().map(deserializeTheatre);
  },

  findById(theatreId) {
    const db = getDb();
    return deserializeTheatre(db.prepare("SELECT * FROM theatres WHERE theatreId = ?").get(theatreId));
  },

  findByName(theatreName) {
    const db = getDb();
    return deserializeTheatre(db.prepare("SELECT * FROM theatres WHERE LOWER(theatreName) = LOWER(?)").get(theatreName));
  },

  create(data) {
    const db = getDb();
    const theatreId = data.theatreId || `tht_${uuidv4().slice(0, 8)}`;
    const createdAt = new Date().toISOString();
    db.prepare(`
      INSERT INTO theatres (
        theatreId, theatreName, location, adminEmail,
        balconySeats, middleSeats, lowerSeats,
        balconySeatPrice, middleSeatPrice, lowerSeatPrice, createdAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      theatreId,
      data.theatreName.trim(),
      data.location.trim(),
      data.adminEmail,
      JSON.stringify(data.balconySeats),
      JSON.stringify(data.middleSeats),
      JSON.stringify(data.lowerSeats),
      Number(data.balconySeatPrice),
      Number(data.middleSeatPrice),
      Number(data.lowerSeatPrice),
      createdAt
    );
    return this.findById(theatreId);
  },

  update(theatreId, updates) {
    const existing = this.findById(theatreId);
    if (!existing) return null;
    const db = getDb();
    db.prepare(`
      UPDATE theatres SET
        theatreName = ?,
        location = ?,
        balconySeats = ?,
        middleSeats = ?,
        lowerSeats = ?,
        balconySeatPrice = ?,
        middleSeatPrice = ?,
        lowerSeatPrice = ?
      WHERE theatreId = ?
    `).run(
      updates.theatreName !== undefined ? updates.theatreName.trim() : existing.theatreName,
      updates.location !== undefined ? updates.location.trim() : existing.location,
      JSON.stringify(updates.balconySeats || existing.balconySeats),
      JSON.stringify(updates.middleSeats || existing.middleSeats),
      JSON.stringify(updates.lowerSeats || existing.lowerSeats),
      updates.balconySeatPrice !== undefined ? Number(updates.balconySeatPrice) : existing.balconySeatPrice,
      updates.middleSeatPrice !== undefined ? Number(updates.middleSeatPrice) : existing.middleSeatPrice,
      updates.lowerSeatPrice !== undefined ? Number(updates.lowerSeatPrice) : existing.lowerSeatPrice,
      theatreId
    );
    return this.findById(theatreId);
  },

  delete(theatreId) {
    const db = getDb();
    const res = db.prepare("DELETE FROM theatres WHERE theatreId = ?").run(theatreId);
    return res.changes > 0;
  },

  count() {
    const db = getDb();
    return db.prepare("SELECT COUNT(*) AS count FROM theatres").get().count;
  },
};

module.exports = theatreModel;

