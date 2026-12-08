const express = require("express");
const { fetchUser, requireAdmin } = require("../middlewares/fetchUser");
const { getMovieReviews, getAllReviews, addReview, deleteReview } = require("../controllers/reviewController");

const router = express.Router();

router.get("/admin", requireAdmin, getAllReviews);
router.get("/movie/:movieId", getMovieReviews);
router.post("/add", fetchUser, addReview);
router.delete("/:id", fetchUser, deleteReview);

module.exports = router;

