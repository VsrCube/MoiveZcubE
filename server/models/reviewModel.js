const { v4: uuidv4 } = require("uuid");
const { getDb } = require("../config/db");

const reviewModel = {
  findByMovieId(movieId) {
    const db = getDb();
    return db.prepare("SELECT * FROM reviews WHERE movieId = ? ORDER BY createdAt DESC").all(movieId);
  },

  findAll() {
    const db = getDb();
    return db.prepare(`
      SELECT r.*, m.movieName
      FROM reviews r
      JOIN movies m ON r.movieId = m.movieId
      ORDER BY r.createdAt DESC
    `).all();
  },

  findById(id) {
    const db = getDb();
    return db.prepare("SELECT * FROM reviews WHERE id = ?").get(id) || null;
  },

  create({ movieId, userEmail, username, rating, comment }) {
    const db = getDb();
    const id = `rev_${uuidv4().slice(0, 8)}`;
    const createdAt = new Date().toISOString();
    db.prepare(`
      INSERT INTO reviews (id, movieId, userEmail, username, rating, comment, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(id, movieId, userEmail.toLowerCase(), username, Number(rating), comment.trim(), createdAt);
    return this.findById(id);
  },

  delete(id) {
    const db = getDb();
    const res = db.prepare("DELETE FROM reviews WHERE id = ?").run(id);
    return res.changes > 0;
  },
};

module.exports = reviewModel;

