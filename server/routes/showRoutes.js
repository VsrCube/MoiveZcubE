const express = require("express");
const { fetchUser, requireAdmin } = require("../middlewares/fetchUser");
const {
  getAllShows,
  getMovieShows,
  getShowById,
  addShow,
  deleteShow,
  lockShowSeats,
  unlockShowSeats,
} = require("../controllers/showController");

const router = express.Router();

router.get("/", getAllShows);
router.get("/getmovieshows/:movieId", getMovieShows);
router.get("/movie/:movieId", getMovieShows);
router.get("/:showId", getShowById);
router.post("/add", requireAdmin, addShow);
router.delete("/:showId", requireAdmin, deleteShow);
router.post("/:showId/lock", fetchUser, lockShowSeats);
router.post("/:showId/unlock", fetchUser, unlockShowSeats);

module.exports = router;

