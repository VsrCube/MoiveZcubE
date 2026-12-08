require("dotenv").config({ path: require("path").join(__dirname, ".env") });
const dns = require("dns");
if (dns.setDefaultResultOrder) {
  dns.setDefaultResultOrder("ipv4first");
}

const http = require("http");
const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const { Server } = require("socket.io");

const { connectDb } = require("./config/db");
const { seedDatabase } = require("./utils/seedData");
const { notFoundApiHandler, errorHandler } = require("./middlewares/errorHandler");

const authRoutes = require("./routes/authRoutes");
const adminRoutes = require("./routes/adminRoutes");
const movieRoutes = require("./routes/movieRoutes");
const theatreRoutes = require("./routes/theatreRoutes");
const showRoutes = require("./routes/showRoutes");
const bookingRoutes = require("./routes/bookingRoutes");
const favoriteRoutes = require("./routes/favoriteRoutes");
const reviewRoutes = require("./routes/reviewRoutes");

async function createApp({ dbPath } = {}) {
  connectDb(dbPath);
  await seedDatabase();

  const app = express();
  const server = http.createServer(app);

  const allowedOrigins = (process.env.CLIENT_ORIGIN || "http://localhost:5174,http://localhost:5173")
    .split(",")
    .map((o) => o.trim());

  const corsOptions = {
    origin(origin, cb) {
      if (!origin || allowedOrigins.includes(origin) || /^http:\/\/localhost:\d+$/.test(origin)) {
        return cb(null, true);
      }
      return cb(new Error("Not allowed by CORS"));
    },
    credentials: true,
  };

  const io = new Server(server, {
    cors: corsOptions,
  });

  io.on("connection", (socket) => {
    socket.on("joinShow", (showId) => {
      if (showId) socket.join(`show:${showId}`);
    });
    socket.on("leaveShow", (showId) => {
      if (showId) socket.leave(`show:${showId}`);
    });
  });

  app.set("io", io);

  app.use(helmet({ crossOriginResourcePolicy: false }));
  app.use(cors(corsOptions));
  app.use(express.json({ limit: "1mb" }));
  app.use(cookieParser());

  // Rate limit auth endpoints gently in production (bypass high limit during local tests)
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: process.env.NODE_ENV === "test" ? 1000 : 120,
    standardHeaders: true,
    legacyHeaders: false,
  });

  app.get("/api/health", (_req, res) => {
    res.json({ success: true, status: "ok", service: "iMovies API", timestamp: new Date().toISOString() });
  });

  app.use("/api/auth/admin", authLimiter, adminRoutes);
  app.use("/api/auth", authLimiter, authRoutes);
  app.use("/api/movie", movieRoutes);
  app.use("/api/theatre", theatreRoutes);
  app.use("/api/shows", showRoutes);
  app.use("/api/bookings", bookingRoutes);
  app.use("/api/favorite", favoriteRoutes);
  app.use("/api/review", reviewRoutes);

  app.use("/api", notFoundApiHandler);
  app.use(errorHandler);

  return { app, server, io };
}

async function startServer() {
  const port = Number(process.env.PORT) || 8000;
  const { server } = await createApp();
  server.listen(port, () => {
    console.log(`iMovies server running on http://localhost:${port}`);
  });
  return server;
}

if (require.main === module) {
  startServer().catch((err) => {
    console.error("Failed to start server:", err);
    process.exit(1);
  });
}

module.exports = { createApp, startServer };

