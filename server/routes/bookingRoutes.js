const express = require("express");
const { fetchUser, requireAdmin } = require("../middlewares/fetchUser");
const {
  createBooking,
  getUserBookings,
  getAllBookings,
  getBookingById,
  cancelBooking,
  rescheduleBooking,
} = require("../controllers/bookingController");

const router = express.Router();

router.post("/create", fetchUser, createBooking);
router.get("/user", fetchUser, getUserBookings);
router.get("/admin", requireAdmin, getAllBookings);
router.get("/:bookingId", fetchUser, getBookingById);
router.patch("/:bookingId/cancel", fetchUser, cancelBooking);
router.patch("/:bookingId/reschedule", fetchUser, rescheduleBooking);

module.exports = router;

