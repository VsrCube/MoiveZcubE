const express = require("express");
const { requireAdmin } = require("../middlewares/fetchUser");
const { getMovies, getMovieById, addMovie, updateMovie, deleteMovie } = require("../controllers/movieController");

const router = express.Router();

router.get("/", getMovies);
router.get("/:id", getMovieById);
router.post("/add", requireAdmin, addMovie);
router.put("/:id", requireAdmin, updateMovie);
router.delete("/:id", requireAdmin, deleteMovie);

module.exports = router;

