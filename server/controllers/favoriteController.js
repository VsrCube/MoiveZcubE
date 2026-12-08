const favoriteModel = require("../models/favoriteModel");
const movieModel = require("../models/movieModel");

function getFavorites(req, res) {
  const favorites = favoriteModel.findByUserEmail(req.user.email);
  res.json({ success: true, favorites });
}

function toggleFavorite(req, res) {
  const { movieId } = req.body;
  if (!movieId) {
    return res.status(400).json({ success: false, message: "movieId is required." });
  }
  const movie = movieModel.findById(movieId);
  if (!movie) {
    return res.status(404).json({ success: false, message: "Movie not found." });
  }
  const result = favoriteModel.toggle(req.user.email, movieId);
  return res.json({
    success: true,
    ...result,
    message: result.favorited ? "Added to your watchlist." : "Removed from your watchlist.",
  });
}

function removeFavorite(req, res) {
  favoriteModel.remove(req.user.email, req.params.movieId);
  return res.json({ success: true, message: "Removed from watchlist." });
}

module.exports = { getFavorites, toggleFavorite, removeFavorite };

