const { v4: uuidv4 } = require("uuid");
const bookingModel = require("../models/bookingModel");
const showModel = require("../models/showModel");
const notificationModel = require("../models/notificationModel");
const { getLiveShow, unlockSeats, emitSeatUpdate } = require("../utils/seatLockManager");

const CONVENIENCE_FEE_RATE = 0.08;

function createBooking(req, res) {
  const { showId, seatIds, paymentMethod = "card", simulateFail = false } = req.body;
  const io = req.app.get("io");

  if (!showId || !Array.isArray(seatIds) || seatIds.length === 0) {
    return res.status(400).json({ success: false, message: "Show and at least one seat are required." });
  }

  const show = getLiveShow(showId);
  if (!show) {
    return res.status(404).json({ success: false, message: "Show not found." });
  }

  const normalizedEmail = req.user.email.toLowerCase();
  const tickets = { ...show.tickets };
  const selectedSeats = [];

  for (const seatId of seatIds) {
    const seat = tickets[seatId];
    if (!seat) {
      return res.status(400).json({ success: false, message: `Invalid seat ID: ${seatId}` });
    }
    if (seat.status === "booked") {
      return res.status(409).json({ success: false, message: `Seat ${seatId} is already booked.` });
    }
    if (seat.status === "locked" && seat.lockedBy !== normalizedEmail) {
      return res.status(409).json({
        success: false,
        message: `Seat ${seatId} is currently held by another guest.`,
      });
    }
    selectedSeats.push({ seatId: seat.seatId, tier: seat.tier, price: seat.price });
  }

  // Simulated payment failure path: automatically release locked seats
  if (simulateFail) {
    unlockSeats({ showId, seatIds, userEmail: normalizedEmail, io });
    return res.status(402).json({
      success: false,
      paymentFailed: true,
      message: "Payment declined by card issuer. Held seats have been released; please try another method.",
    });
  }

  const subtotal = selectedSeats.reduce((sum, s) => sum + Number(s.price), 0);
  const convenienceFee = Math.round(subtotal * CONVENIENCE_FEE_RATE);
  const totalAmount = subtotal + convenienceFee;
  const bookingId = `IMV-${uuidv4().slice(0, 8).toUpperCase()}`;

  for (const s of selectedSeats) {
    tickets[s.seatId] = {
      ...tickets[s.seatId],
      status: "booked",
      lockedBy: null,
      lockExpiresAt: null,
      bookingId,
    };
  }

  showModel.saveTickets(showId, tickets);
  emitSeatUpdate(io, showId, tickets);

  const booking = bookingModel.create({
    bookingId,
    userId: req.user.id,
    userEmail: normalizedEmail,
    showId: show.showId,
    movieId: show.movieId,
    movieName: show.movieName,
    theatreName: show.theatreName,
    showdate: show.showdate,
    showtime: show.showtime,
    ticketsData: selectedSeats,
    subtotal,
    convenienceFee,
    totalAmount,
    paymentMethod,
    paymentStatus: "paid",
    bookingStatus: "confirmed",
  });

  notificationModel.create({
    userEmail: normalizedEmail,
    title: `Booking Confirmed: ${show.movieName}`,
    message: `E-Ticket ${bookingId} for seats ${seatIds.join(", ")} at ${show.theatreName} (${show.showdate} ${show.showtime}).`,
    type: "booking",
  });

  return res.status(201).json({
    success: true,
    message: "Payment successful! E-Ticket confirmed.",
    booking,
  });
}

function getUserBookings(req, res) {
  const bookings = bookingModel.findByUserEmail(req.user.email);
  return res.json({ success: true, bookings });
}

function getAllBookings(_req, res) {
  const bookings = bookingModel.findAll();
  return res.json({ success: true, bookings });
}

function getBookingById(req, res) {
  const booking = bookingModel.findById(req.params.bookingId);
  if (!booking) {
    return res.status(404).json({ success: false, message: "Booking not found." });
  }
  if (req.user.role !== "admin" && booking.userEmail.toLowerCase() !== req.user.email.toLowerCase()) {
    return res.status(403).json({ success: false, message: "Access denied." });
  }
  return res.json({ success: true, booking });
}

function cancelBooking(req, res) {
  const booking = bookingModel.findById(req.params.bookingId);
  if (!booking) {
    return res.status(404).json({ success: false, message: "Booking not found." });
  }
  if (req.user.role !== "admin" && booking.userEmail.toLowerCase() !== req.user.email.toLowerCase()) {
    return res.status(403).json({ success: false, message: "Access denied." });
  }
  if (booking.bookingStatus === "cancelled") {
    return res.status(400).json({ success: false, message: "Booking is already cancelled." });
  }

  const show = getLiveShow(booking.showId);
  if (show) {
    const tickets = { ...show.tickets };
    for (const item of booking.ticketsData || []) {
      if (tickets[item.seatId] && tickets[item.seatId].bookingId === booking.bookingId) {
        tickets[item.seatId] = {
          ...tickets[item.seatId],
          status: "available",
          lockedBy: null,
          lockExpiresAt: null,
          bookingId: null,
        };
      }
    }
    showModel.saveTickets(show.showId, tickets);
    emitSeatUpdate(req.app.get("io"), show.showId, tickets);
  }

  const updated = bookingModel.updateStatus(booking.bookingId, {
    bookingStatus: "cancelled",
    paymentStatus: "refunded",
  });

  notificationModel.create({
    userEmail: booking.userEmail,
    title: `Booking Cancelled: ${booking.movieName}`,
    message: `Booking ${booking.bookingId} cancelled and ₹${booking.totalAmount} marked for refund.`,
    type: "cancellation",
  });

  return res.json({ success: true, message: "Booking cancelled and refund initiated.", booking: updated });
}

function rescheduleBooking(req, res) {
  const { newShowId } = req.body;
  const booking = bookingModel.findById(req.params.bookingId);
  if (!booking) {
    return res.status(404).json({ success: false, message: "Booking not found." });
  }
  if (req.user.role !== "admin" && booking.userEmail.toLowerCase() !== req.user.email.toLowerCase()) {
    return res.status(403).json({ success: false, message: "Access denied." });
  }
  if (booking.bookingStatus !== "confirmed") {
    return res.status(400).json({ success: false, message: "Only confirmed bookings can be rescheduled." });
  }

  const targetShow = getLiveShow(newShowId);
  if (!targetShow) {
    return res.status(404).json({ success: false, message: "Target show not found." });
  }
  if (targetShow.movieId !== booking.movieId) {
    return res.status(400).json({ success: false, message: "Can only reschedule to another show of the same movie." });
  }

  const neededCount = (booking.ticketsData || []).length;
  const targetTickets = { ...targetShow.tickets };

  // Try matching same seat IDs first; otherwise auto-assign contiguous available seats
  let assignedSeats = [];
  const sameSeatsAvailable = (booking.ticketsData || []).every(
    (s) => targetTickets[s.seatId] && targetTickets[s.seatId].status === "available"
  );

  if (sameSeatsAvailable) {
    assignedSeats = (booking.ticketsData || []).map((s) => targetTickets[s.seatId]);
  } else {
    assignedSeats = Object.values(targetTickets)
      .filter((s) => s.status === "available")
      .slice(0, neededCount);
  }

  if (assignedSeats.length < neededCount) {
    return res.status(409).json({
      success: false,
      message: "Target show does not have enough available seats to reschedule.",
    });
  }

  // Free old show seats
  const oldShow = getLiveShow(booking.showId);
  if (oldShow) {
    const oldTickets = { ...oldShow.tickets };
    for (const s of booking.ticketsData || []) {
      if (oldTickets[s.seatId] && oldTickets[s.seatId].bookingId === booking.bookingId) {
        oldTickets[s.seatId] = {
          ...oldTickets[s.seatId],
          status: "available",
          bookingId: null,
        };
      }
    }
    showModel.saveTickets(oldShow.showId, oldTickets);
    emitSeatUpdate(req.app.get("io"), oldShow.showId, oldTickets);
  }

  // Book target show seats
  const newTicketsData = assignedSeats.map((seat) => {
    targetTickets[seat.seatId] = {
      ...seat,
      status: "booked",
      lockedBy: null,
      lockExpiresAt: null,
      bookingId: booking.bookingId,
    };
    return { seatId: seat.seatId, tier: seat.tier, price: seat.price };
  });

  showModel.saveTickets(targetShow.showId, targetTickets);
  emitSeatUpdate(req.app.get("io"), targetShow.showId, targetTickets);

  const updated = bookingModel.updateStatus(booking.bookingId, {
    showId: targetShow.showId,
    theatreName: targetShow.theatreName,
    showdate: targetShow.showdate,
    showtime: targetShow.showtime,
    ticketsData: newTicketsData,
  });

  return res.json({
    success: true,
    message: `Booking rescheduled to ${targetShow.showdate} at ${targetShow.showtime}.`,
    booking: updated,
  });
}

module.exports = {
  createBooking,
  getUserBookings,
  getAllBookings,
  getBookingById,
  cancelBooking,
  rescheduleBooking,
};

