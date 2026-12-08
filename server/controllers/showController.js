const showModel = require("../models/showModel");
const movieModel = require("../models/movieModel");
const theatreModel = require("../models/theatreModel");
const { getLiveShow, lockSeats, unlockSeats } = require("../utils/seatLockManager");

function summarizeShowAvailability(show) {
  const seats = Object.values(show.tickets || {});
  const totalSeats = seats.length;
  const bookedSeats = seats.filter((s) => s.status === "booked").length;
  const lockedSeats = seats.filter((s) => s.status === "locked").length;
  return {
    ...show,
    availableCount: totalSeats - bookedSeats - lockedSeats,
    totalSeats,
  };
}

function getAllShows(_req, res) {
  const shows = showModel.findAll().map(summarizeShowAvailability);
  res.json({ success: true, shows });
}

function getMovieShows(req, res) {
  const { movieId } = req.params;
  const movie = movieModel.findById(movieId);
  if (!movie) {
    return res.status(404).json({ success: false, message: "Movie not found." });
  }
  const shows = showModel.findByMovieId(movieId).map((s) => {
    const live = getLiveShow(s.showId) || s;
    return summarizeShowAvailability(live);
  });
  return res.json({ success: true, movie, showData: shows });
}

function getShowById(req, res) {
  const show = getLiveShow(req.params.showId);
  if (!show) {
    return res.status(404).json({ success: false, message: "Show not found." });
  }
  return res.json({ success: true, show: summarizeShowAvailability(show) });
}

function addShow(req, res) {
  const { movieId, theatreId, theatreName, showdate, showtime } = req.body;
  if (!movieId || (!theatreId && !theatreName) || !showdate || !showtime) {
    return res.status(400).json({ success: false, message: "Movie, theatre, date, and showtime are required." });
  }

  const movie = movieModel.findById(movieId);
  if (!movie) {
    return res.status(404).json({ success: false, message: "Selected movie does not exist." });
  }

  const theatre = theatreId ? theatreModel.findById(theatreId) : theatreModel.findByName(theatreName);
  if (!theatre) {
    return res.status(404).json({ success: false, message: "Selected theatre does not exist." });
  }

  const show = showModel.create({
    adminEmail: req.user.email,
    movieId: movie.movieId,
    theatre,
    showdate,
    showtime,
  });

  return res.status(201).json({ success: true, message: "Show scheduled successfully.", show });
}

function deleteShow(req, res) {
  const deleted = showModel.delete(req.params.showId);
  if (!deleted) {
    return res.status(404).json({ success: false, message: "Show not found." });
  }
  return res.json({ success: true, message: "Show removed." });
}

function lockShowSeats(req, res) {
  const { seatIds } = req.body;
  const io = req.app.get("io");
  const result = lockSeats({
    showId: req.params.showId,
    seatIds,
    userEmail: req.user.email,
    io,
  });
  if (result.status !== 200) {
    return res.status(result.status).json({
      success: false,
      message: result.message,
      conflicts: result.conflicts,
      tickets: result.tickets,
    });
  }
  return res.json({
    success: true,
    message: "Seats temporarily locked for 5 minutes.",
    lockExpiresAt: result.lockExpiresAt,
    show: summarizeShowAvailability(result.show),
  });
}

function unlockShowSeats(req, res) {
  const { seatIds } = req.body || {};
  const io = req.app.get("io");
  const result = unlockSeats({
    showId: req.params.showId,
    seatIds,
    userEmail: req.user.email,
    io,
  });
  if (result.status !== 200) {
    return res.status(result.status).json({ success: false, message: result.message });
  }
  return res.json({ success: true, show: summarizeShowAvailability(result.show) });
}

module.exports = {
  getAllShows,
  getMovieShows,
  getShowById,
  addShow,
  deleteShow,
  lockShowSeats,
  unlockShowSeats,
};

