const express = require("express");
const { fetchUser } = require("../middlewares/fetchUser");
const { getFavorites, toggleFavorite, removeFavorite } = require("../controllers/favoriteController");

const router = express.Router();

router.get("/", fetchUser, getFavorites);
router.post("/toggle", fetchUser, toggleFavorite);
router.delete("/:movieId", fetchUser, removeFavorite);

module.exports = router;

