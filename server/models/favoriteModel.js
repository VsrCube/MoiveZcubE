const { v4: uuidv4 } = require("uuid");
const { getDb } = require("../config/db");

const favoriteModel = {
  findByUserEmail(userEmail) {
    const db = getDb();
    return db.prepare(`
      SELECT f.id, f.movieId, f.createdAt, m.movieName, m.description, m.genres, m.releaseDate, m.runtime, m.certification, m.language, m.media,
        COALESCE((SELECT ROUND(AVG(r.rating), 1) FROM reviews r WHERE r.movieId = m.movieId), 0) AS avgRating
      FROM favorites f
      JOIN movies m ON f.movieId = m.movieId
      WHERE LOWER(f.userEmail) = LOWER(?)
      ORDER BY f.createdAt DESC
    `).all(userEmail).map((row) => ({
      ...row,
      genres: JSON.parse(row.genres),
      media: JSON.parse(row.media),
    }));
  },

  isFavorite(userEmail, movieId) {
    const db = getDb();
    return Boolean(
      db.prepare("SELECT 1 FROM favorites WHERE LOWER(userEmail) = LOWER(?) AND movieId = ?").get(userEmail, movieId)
    );
  },

  toggle(userEmail, movieId) {
    const db = getDb();
    const existing = db
      .prepare("SELECT id FROM favorites WHERE LOWER(userEmail) = LOWER(?) AND movieId = ?")
      .get(userEmail, movieId);

    if (existing) {
      db.prepare("DELETE FROM favorites WHERE id = ?").run(existing.id);
      return { favorited: false };
    }

    db.prepare("INSERT INTO favorites (id, userEmail, movieId, createdAt) VALUES (?, ?, ?, ?)").run(
      uuidv4(),
      userEmail.toLowerCase(),
      movieId,
      new Date().toISOString()
    );
    return { favorited: true };
  },

  remove(userEmail, movieId) {
    const db = getDb();
    const res = db
      .prepare("DELETE FROM favorites WHERE LOWER(userEmail) = LOWER(?) AND movieId = ?")
      .run(userEmail, movieId);
    return res.changes > 0;
  },
};

module.exports = favoriteModel;

