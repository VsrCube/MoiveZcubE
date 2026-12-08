const reviewModel = require("../models/reviewModel");
const movieModel = require("../models/movieModel");

function getMovieReviews(req, res) {
  const reviews = reviewModel.findByMovieId(req.params.movieId);
  res.json({ success: true, reviews });
}

function getAllReviews(_req, res) {
  const reviews = reviewModel.findAll();
  res.json({ success: true, reviews });
}

function addReview(req, res) {
  const { movieId, rating, comment } = req.body;
  if (!movieId) {
    return res.status(400).json({ success: false, message: "movieId is required." });
  }
  const movie = movieModel.findById(movieId);
  if (!movie) {
    return res.status(404).json({ success: false, message: "Movie not found." });
  }
  const numRating = Number(rating);
  if (!numRating || numRating < 1 || numRating > 5) {
    return res.status(400).json({ success: false, message: "Rating must be between 1 and 5." });
  }
  if (!comment || comment.trim().length < 3) {
    return res.status(400).json({ success: false, message: "Review comment must be at least 3 characters." });
  }

  const review = reviewModel.create({
    movieId,
    userEmail: req.user.email,
    username: req.user.username,
    rating: numRating,
    comment,
  });

  return res.status(201).json({ success: true, message: "Review posted.", review });
}

function deleteReview(req, res) {
  const review = reviewModel.findById(req.params.id);
  if (!review) {
    return res.status(404).json({ success: false, message: "Review not found." });
  }
  if (req.user.role !== "admin" && review.userEmail.toLowerCase() !== req.user.email.toLowerCase()) {
    return res.status(403).json({ success: false, message: "You can only delete your own reviews." });
  }
  reviewModel.delete(req.params.id);
  return res.json({ success: true, message: "Review deleted." });
}

module.exports = { getMovieReviews, getAllReviews, addReview, deleteReview };

