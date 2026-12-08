const { v4: uuidv4 } = require("uuid");
const { getDb } = require("../config/db");

function deserializeMovie(row) {
  if (!row) return null;
  return {
    ...row,
    genres: JSON.parse(row.genres),
    cast: JSON.parse(row.cast),
    media: JSON.parse(row.media),
    featured: Boolean(row.featured),
  };
}

const movieModel = {
  findAll({ search = "", genre = "", language = "", sort = "newest" } = {}) {
    const db = getDb();
    let rows = db.prepare(`
      SELECT m.*,
        COALESCE((SELECT ROUND(AVG(r.rating), 1) FROM reviews r WHERE r.movieId = m.movieId), 0) AS avgRating,
        COALESCE((SELECT COUNT(*) FROM reviews r WHERE r.movieId = m.movieId), 0) AS reviewCount
      FROM movies m
    `).all().map(deserializeMovie);

    if (search) {
      const q = search.toLowerCase();
      rows = rows.filter(
        (m) =>
          m.movieName.toLowerCase().includes(q) ||
          m.description.toLowerCase().includes(q) ||
          m.genres.some((g) => g.toLowerCase().includes(q)) ||
          m.cast.some((c) => c.toLowerCase().includes(q))
      );
    }

    if (genre && genre !== "All") {
      rows = rows.filter((m) => m.genres.some((g) => g.toLowerCase() === genre.toLowerCase()));
    }

    if (language && language !== "All") {
      rows = rows.filter((m) => m.language.toLowerCase() === language.toLowerCase());
    }

    if (sort === "rating") {
      rows.sort((a, b) => b.avgRating - a.avgRating || b.reviewCount - a.reviewCount);
    } else if (sort === "title") {
      rows.sort((a, b) => a.movieName.localeCompare(b.movieName));
    } else {
      rows.sort((a, b) => new Date(b.releaseDate) - new Date(a.releaseDate));
    }

    return rows;
  },

  findById(movieId) {
    const db = getDb();
    const row = db.prepare(`
      SELECT m.*,
        COALESCE((SELECT ROUND(AVG(r.rating), 1) FROM reviews r WHERE r.movieId = m.movieId), 0) AS avgRating,
        COALESCE((SELECT COUNT(*) FROM reviews r WHERE r.movieId = m.movieId), 0) AS reviewCount
      FROM movies m WHERE m.movieId = ?
    `).get(movieId);
    return deserializeMovie(row);
  },

  create(data) {
    const db = getDb();
    const movieId = data.movieId || `mov_${uuidv4().slice(0, 8)}`;
    const createdAt = new Date().toISOString();
    db.prepare(`
      INSERT INTO movies (movieId, movieName, description, genres, releaseDate, runtime, certification, language, cast, media, featured, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      movieId,
      data.movieName.trim(),
      data.description.trim(),
      JSON.stringify(data.genres),
      data.releaseDate,
      Number(data.runtime),
      data.certification || "UA",
      data.language || "English",
      JSON.stringify(data.cast || []),
      JSON.stringify(data.media || { poster: "/posters/default.jpg", backdrop: "/posters/default.jpg" }),
      data.featured ? 1 : 0,
      createdAt
    );
    return this.findById(movieId);
  },

  update(movieId, updates) {
    const existing = this.findById(movieId);
    if (!existing) return null;
    const db = getDb();
    db.prepare(`
      UPDATE movies SET
        movieName = ?,
        description = ?,
        genres = ?,
        releaseDate = ?,
        runtime = ?,
        certification = ?,
        language = ?,
        cast = ?,
        media = ?,
        featured = ?
      WHERE movieId = ?
    `).run(
      updates.movieName !== undefined ? updates.movieName.trim() : existing.movieName,
      updates.description !== undefined ? updates.description.trim() : existing.description,
      JSON.stringify(updates.genres !== undefined ? updates.genres : existing.genres),
      updates.releaseDate !== undefined ? updates.releaseDate : existing.releaseDate,
      updates.runtime !== undefined ? Number(updates.runtime) : existing.runtime,
      updates.certification !== undefined ? updates.certification : existing.certification,
      updates.language !== undefined ? updates.language : existing.language,
      JSON.stringify(updates.cast !== undefined ? updates.cast : existing.cast),
      JSON.stringify(updates.media !== undefined ? updates.media : existing.media),
      updates.featured !== undefined ? (updates.featured ? 1 : 0) : existing.featured ? 1 : 0,
      movieId
    );
    return this.findById(movieId);
  },

  delete(movieId) {
    const db = getDb();
    const res = db.prepare("DELETE FROM movies WHERE movieId = ?").run(movieId);
    return res.changes > 0;
  },

  count() {
    const db = getDb();
    return db.prepare("SELECT COUNT(*) AS count FROM movies").get().count;
  },
};

module.exports = movieModel;

