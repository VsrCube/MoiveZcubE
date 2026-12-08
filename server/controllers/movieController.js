const movieModel = require("../models/movieModel");

function getMovies(req, res) {
  const { search = "", genre = "", language = "", sort = "newest" } = req.query;
  const movies = movieModel.findAll({ search, genre, language, sort });
  res.json({ success: true, movies });
}

function getMovieById(req, res) {
  const movie = movieModel.findById(req.params.id);
  if (!movie) {
    return res.status(404).json({ success: false, message: "Movie not found." });
  }
  return res.json({ success: true, movie });
}

function addMovie(req, res) {
  const { movieName, description, genres, releaseDate, runtime, certification, language, cast, media, featured } =
    req.body;

  if (!movieName || movieName.trim().length < 2) {
    return res.status(400).json({ success: false, message: "Movie name must be at least 2 characters." });
  }
  if (!description || description.trim().length < 10) {
    return res.status(400).json({ success: false, message: "Description must be at least 10 characters." });
  }
  const genreList = Array.isArray(genres)
    ? genres.filter(Boolean)
    : typeof genres === "string"
      ? genres.split(",").map((g) => g.trim()).filter(Boolean)
      : [];
  if (genreList.length === 0) {
    return res.status(400).json({ success: false, message: "At least one genre is required." });
  }
  if (!releaseDate) {
    return res.status(400).json({ success: false, message: "Release date is required." });
  }
  if (!runtime || Number(runtime) <= 0) {
    return res.status(400).json({ success: false, message: "Valid runtime in minutes is required." });
  }

  const castList = Array.isArray(cast)
    ? cast.filter(Boolean)
    : typeof cast === "string"
      ? cast.split(",").map((c) => c.trim()).filter(Boolean)
      : [];

  const movie = movieModel.create({
    movieName,
    description,
    genres: genreList,
    releaseDate,
    runtime: Number(runtime),
    certification: certification || "UA",
    language: language || "English",
    cast: castList,
    media:
      typeof media === "string"
        ? { poster: media, backdrop: media }
        : media || { poster: "/posters/crimson-eclipse.jpg", backdrop: "/posters/crimson-eclipse.jpg" },
    featured: Boolean(featured),
  });

  return res.status(201).json({ success: true, message: "Movie added successfully.", movie });
}

function updateMovie(req, res) {
  const updated = movieModel.update(req.params.id, req.body);
  if (!updated) {
    return res.status(404).json({ success: false, message: "Movie not found." });
  }
  return res.json({ success: true, message: "Movie updated.", movie: updated });
}

function deleteMovie(req, res) {
  const deleted = movieModel.delete(req.params.id);
  if (!deleted) {
    return res.status(404).json({ success: false, message: "Movie not found." });
  }
  return res.json({ success: true, message: "Movie deleted." });
}

module.exports = { getMovies, getMovieById, addMovie, updateMovie, deleteMovie };

