const express = require("express");
const { requireAdmin } = require("../middlewares/fetchUser");
const { getTheatres, getTheatreById, addTheatre, updateTheatre, deleteTheatre } = require("../controllers/theatreController");

const router = express.Router();

router.get("/", getTheatres);
router.get("/:id", getTheatreById);
router.post("/add", requireAdmin, addTheatre);
router.put("/:id", requireAdmin, updateTheatre);
router.delete("/:id", requireAdmin, deleteTheatre);

module.exports = router;

