const bcrypt = require("bcryptjs");
const userModel = require("../models/userModel");
const adminModel = require("../models/adminModel");
const bookingModel = require("../models/bookingModel");
const movieModel = require("../models/movieModel");
const theatreModel = require("../models/theatreModel");
const showModel = require("../models/showModel");
const notificationModel = require("../models/notificationModel");
const { signToken } = require("../middlewares/fetchUser");

function sanitizeAccount(account, role) {
  if (!account) return null;
  const { password: _password, ...safe } = account;
  return { ...safe, role };
}

function setAuthCookie(res, token) {
  res.cookie("imovies_token", token, {
    httpOnly: true,
    sameSite: "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

function buildAuthHandlers(model, role) {
  return {
    async register(req, res, next) {
      try {
        const { username, email, password, phone } = req.body;
        if (!username || username.trim().length < 3) {
          return res.status(400).json({ success: false, message: "Username must be at least 3 characters." });
        }
        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          return res.status(400).json({ success: false, message: "Please provide a valid email address." });
        }
        if (!password || password.length < 8) {
          return res.status(400).json({ success: false, message: "Password must be at least 8 characters." });
        }

        if (model.findByEmail(email)) {
          return res.status(409).json({ success: false, message: "An account with this email already exists." });
        }
        if (model.findByUsername(username)) {
          return res.status(409).json({ success: false, message: "This username is already taken." });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);
        const created = model.create({ username, email, password: hashedPassword, phone });
        const safeUser = sanitizeAccount(created, role);
        const token = signToken({ id: created.id, email: created.email, username: created.username, role });

        setAuthCookie(res, token);
        return res.status(201).json({
          success: true,
          message: `${role === "admin" ? "Admin" : "Account"} created successfully.`,
          token,
          user: safeUser,
        });
      } catch (err) {
        return next(err);
      }
    },

    async login(req, res, next) {
      try {
        const { email, password } = req.body;
        if (!email || !password) {
          return res.status(400).json({ success: false, message: "Email and password are required." });
        }

        const account = model.findByEmail(email);
        if (!account) {
          return res.status(401).json({ success: false, message: "Invalid email or password." });
        }

        const valid = await bcrypt.compare(password, account.password);
        if (!valid) {
          return res.status(401).json({ success: false, message: "Invalid email or password." });
        }

        const safeUser = sanitizeAccount(account, role);
        const token = signToken({ id: account.id, email: account.email, username: account.username, role });
        setAuthCookie(res, token);

        return res.json({
          success: true,
          message: "Signed in successfully.",
          token,
          user: safeUser,
        });
      } catch (err) {
        return next(err);
      }
    },

    logout(_req, res) {
      res.clearCookie("imovies_token");
      return res.json({ success: true, message: "Signed out successfully." });
    },

    me(req, res) {
      if (req.user.role !== role) {
        return res.status(403).json({ success: false, message: `Requires ${role} session.` });
      }
      const account = model.findById(req.user.id);
      if (!account) {
        return res.status(404).json({ success: false, message: "Account not found." });
      }
      return res.json({ success: true, user: sanitizeAccount(account, role) });
    },
  };
}

const userAuth = buildAuthHandlers(userModel, "user");
const adminAuth = buildAuthHandlers(adminModel, "admin");

async function updateProfile(req, res, next) {
  try {
    const model = req.user.role === "admin" ? adminModel : userModel;
    const { username, phone } = req.body;
    if (username && username.trim().length < 3) {
      return res.status(400).json({ success: false, message: "Username must be at least 3 characters." });
    }
    if (username) {
      const existing = model.findByUsername(username);
      if (existing && existing.id !== req.user.id) {
        return res.status(409).json({ success: false, message: "Username already taken." });
      }
    }
    const updated = model.updateProfile(req.user.id, { username, phone });
    return res.json({
      success: true,
      message: "Profile updated.",
      user: sanitizeAccount(updated, req.user.role),
    });
  } catch (err) {
    return next(err);
  }
}

async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || newPassword.length < 8) {
      return res.status(400).json({ success: false, message: "New password must be at least 8 characters." });
    }
    const model = req.user.role === "admin" ? adminModel : userModel;
    const account = model.findById(req.user.id);
    if (!account) {
      return res.status(404).json({ success: false, message: "Account not found." });
    }
    const valid = await bcrypt.compare(currentPassword, account.password);
    if (!valid) {
      return res.status(401).json({ success: false, message: "Current password is incorrect." });
    }
    const salt = await bcrypt.genSalt(10);
    const hashed = await bcrypt.hash(newPassword, salt);
    model.updatePassword(req.user.id, hashed);
    return res.json({ success: true, message: "Password updated successfully." });
  } catch (err) {
    return next(err);
  }
}

function getNotifications(req, res) {
  const notifications = notificationModel.findByUserEmail(req.user.email);
  return res.json({ success: true, notifications });
}

function markNotificationsRead(req, res) {
  notificationModel.markAllRead(req.user.email);
  return res.json({ success: true });
}

function getAdminAnalytics(_req, res) {
  const bookings = bookingModel.findAll();
  const movies = movieModel.findAll();
  const theatres = theatreModel.findAll();
  const shows = showModel.findAll();

  const confirmedBookings = bookings.filter((b) => b.bookingStatus === "confirmed");
  const totalRevenue = confirmedBookings.reduce((sum, b) => sum + Number(b.totalAmount || 0), 0);
  const totalTicketsSold = confirmedBookings.reduce(
    (sum, b) => sum + (Array.isArray(b.ticketsData) ? b.ticketsData.length : 0),
    0
  );

  // Revenue by movie
  const movieRevenueMap = {};
  for (const m of movies) {
    movieRevenueMap[m.movieName] = 0;
  }
  for (const b of confirmedBookings) {
    movieRevenueMap[b.movieName] = (movieRevenueMap[b.movieName] || 0) + Number(b.totalAmount || 0);
  }

  // Theatre occupancy
  const theatreOccupancy = theatres.map((t) => {
    const theatreShows = shows.filter((s) => s.theatreId === t.theatreId);
    let totalSeats = 0;
    let bookedSeats = 0;
    for (const s of theatreShows) {
      const vals = Object.values(s.tickets || {});
      totalSeats += vals.length;
      bookedSeats += vals.filter((seat) => seat.status === "booked").length;
    }
    return {
      theatreName: t.theatreName,
      totalSeats,
      bookedSeats,
      occupancyRate: totalSeats > 0 ? Math.round((bookedSeats / totalSeats) * 100) : 0,
    };
  });

  return res.json({
    success: true,
    analytics: {
      totalRevenue,
      totalBookings: bookings.length,
      confirmedBookings: confirmedBookings.length,
      totalTicketsSold,
      totalMovies: movies.length,
      totalTheatres: theatres.length,
      totalShows: shows.length,
      totalUsers: userModel.count(),
      revenueByMovie: Object.entries(movieRevenueMap).map(([movieName, revenue]) => ({
        movieName,
        revenue,
      })),
      theatreOccupancy,
      recentBookings: bookings.slice(0, 8),
    },
  });
}

module.exports = {
  userAuth,
  adminAuth,
  updateProfile,
  changePassword,
  getNotifications,
  markNotificationsRead,
  getAdminAnalytics,
};

