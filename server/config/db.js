const fs = require("fs");
const path = require("path");
const { DatabaseSync } = require("node:sqlite");

let dbInstance = null;

function initSchema(db) {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      phone TEXT DEFAULT '',
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admins (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS movies (
      movieId TEXT PRIMARY KEY,
      movieName TEXT NOT NULL,
      description TEXT NOT NULL,
      genres TEXT NOT NULL,
      releaseDate TEXT NOT NULL,
      runtime INTEGER NOT NULL,
      certification TEXT NOT NULL,
      language TEXT NOT NULL,
      cast TEXT NOT NULL,
      media TEXT NOT NULL,
      featured INTEGER NOT NULL DEFAULT 0,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS theatres (
      theatreId TEXT PRIMARY KEY,
      theatreName TEXT NOT NULL UNIQUE,
      location TEXT NOT NULL,
      adminEmail TEXT NOT NULL,
      balconySeats TEXT NOT NULL,
      middleSeats TEXT NOT NULL,
      lowerSeats TEXT NOT NULL,
      balconySeatPrice REAL NOT NULL,
      middleSeatPrice REAL NOT NULL,
      lowerSeatPrice REAL NOT NULL,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS shows (
      showId TEXT PRIMARY KEY,
      adminEmail TEXT NOT NULL,
      movieId TEXT NOT NULL,
      theatreId TEXT NOT NULL,
      theatreName TEXT NOT NULL,
      showdate TEXT NOT NULL,
      showtime TEXT NOT NULL,
      tickets TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      FOREIGN KEY (movieId) REFERENCES movies(movieId) ON DELETE CASCADE,
      FOREIGN KEY (theatreId) REFERENCES theatres(theatreId) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS bookings (
      bookingId TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      userEmail TEXT NOT NULL,
      showId TEXT NOT NULL,
      movieId TEXT NOT NULL,
      movieName TEXT NOT NULL,
      theatreName TEXT NOT NULL,
      showdate TEXT NOT NULL,
      showtime TEXT NOT NULL,
      ticketsData TEXT NOT NULL,
      subtotal REAL NOT NULL,
      convenienceFee REAL NOT NULL,
      totalAmount REAL NOT NULL,
      paymentMethod TEXT NOT NULL,
      paymentStatus TEXT NOT NULL,
      bookingStatus TEXT NOT NULL,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS favorites (
      id TEXT PRIMARY KEY,
      userEmail TEXT NOT NULL,
      movieId TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      UNIQUE(userEmail, movieId),
      FOREIGN KEY (movieId) REFERENCES movies(movieId) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id TEXT PRIMARY KEY,
      movieId TEXT NOT NULL,
      userEmail TEXT NOT NULL,
      username TEXT NOT NULL,
      rating INTEGER NOT NULL,
      comment TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      FOREIGN KEY (movieId) REFERENCES movies(movieId) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      userEmail TEXT NOT NULL,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      type TEXT NOT NULL,
      read INTEGER NOT NULL DEFAULT 0,
      createdAt TEXT NOT NULL
    );
  `);
}

function connectDb(customPath) {
  if (dbInstance && !customPath) {
    return dbInstance;
  }

  const dbPath = customPath || process.env.DB_PATH || path.join(__dirname, "..", "data", "imovies.db");
  if (dbPath !== ":memory:") {
    const dir = path.dirname(path.resolve(dbPath));
    fs.mkdirSync(dir, { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  initSchema(db);
  dbInstance = db;
  return dbInstance;
}

function getDb() {
  if (!dbInstance) {
    return connectDb();
  }
  return dbInstance;
}

function closeDb() {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

module.exports = { connectDb, getDb, closeDb };

