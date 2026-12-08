const showModel = require("../models/showModel");

const LOCK_TTL_MS = 5 * 60 * 1000;

function cleanExpiredLocks(tickets, now = Date.now()) {
  let changed = false;
  const cleaned = { ...tickets };
  for (const seatId of Object.keys(cleaned)) {
    const seat = cleaned[seatId];
    if (seat.status === "locked" && seat.lockExpiresAt && seat.lockExpiresAt <= now) {
      cleaned[seatId] = {
        ...seat,
        status: "available",
        lockedBy: null,
        lockExpiresAt: null,
      };
      changed = true;
    }
  }
  return { tickets: cleaned, changed };
}

function getLiveShow(showId) {
  const show = showModel.findById(showId);
  if (!show) return null;
  const { tickets, changed } = cleanExpiredLocks(show.tickets);
  if (changed) {
    return showModel.saveTickets(showId, tickets);
  }
  return show;
}

function emitSeatUpdate(io, showId, tickets) {
  if (io) {
    io.to(`show:${showId}`).emit("seatUpdate", { showId, tickets });
  }
}

function lockSeats({ showId, seatIds, userEmail, io }) {
  const show = getLiveShow(showId);
  if (!show) {
    return { status: 404, message: "Show not found" };
  }
  if (!Array.isArray(seatIds) || seatIds.length === 0) {
    return { status: 400, message: "Select at least one seat." };
  }

  const normalizedEmail = userEmail.toLowerCase();
  const tickets = { ...show.tickets };
  const conflicts = [];

  for (const seatId of seatIds) {
    const seat = tickets[seatId];
    if (!seat) {
      return { status: 400, message: `Invalid seat: ${seatId}` };
    }
    if (seat.status === "booked") {
      conflicts.push(seatId);
    } else if (seat.status === "locked" && seat.lockedBy !== normalizedEmail) {
      conflicts.push(seatId);
    }
  }

  if (conflicts.length > 0) {
    return {
      status: 409,
      message: `Seats already taken or locked: ${conflicts.join(", ")}`,
      conflicts,
      tickets,
    };
  }

  const lockExpiresAt = Date.now() + LOCK_TTL_MS;
  for (const seatId of seatIds) {
    tickets[seatId] = {
      ...tickets[seatId],
      status: "locked",
      lockedBy: normalizedEmail,
      lockExpiresAt,
    };
  }

  const updated = showModel.saveTickets(showId, tickets);
  emitSeatUpdate(io, showId, updated.tickets);
  return { status: 200, show: updated, lockExpiresAt };
}

function unlockSeats({ showId, seatIds, userEmail, io }) {
  const show = getLiveShow(showId);
  if (!show) {
    return { status: 404, message: "Show not found" };
  }
  const normalizedEmail = userEmail.toLowerCase();
  const tickets = { ...show.tickets };
  const targetIds = Array.isArray(seatIds) && seatIds.length > 0 ? seatIds : Object.keys(tickets);

  for (const seatId of targetIds) {
    const seat = tickets[seatId];
    if (seat && seat.status === "locked" && seat.lockedBy === normalizedEmail) {
      tickets[seatId] = {
        ...seat,
        status: "available",
        lockedBy: null,
        lockExpiresAt: null,
      };
    }
  }

  const updated = showModel.saveTickets(showId, tickets);
  emitSeatUpdate(io, showId, updated.tickets);
  return { status: 200, show: updated };
}

module.exports = {
  LOCK_TTL_MS,
  cleanExpiredLocks,
  getLiveShow,
  lockSeats,
  unlockSeats,
  emitSeatUpdate,
};

