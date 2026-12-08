const jwt = require("jsonwebtoken");

function getJwtSecret() {
  return process.env.JWT_SECRET || "imovies_dev_secret_change_in_production_2026";
}

function signToken(payload) {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: "7d" });
}

function extractToken(req) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }
  if (req.cookies && req.cookies.imovies_token) {
    return req.cookies.imovies_token;
  }
  return null;
}

function fetchUser(req, res, next) {
  const token = extractToken(req);
  if (!token) {
    return res.status(401).json({ success: false, message: "Authentication required. Please sign in." });
  }
  try {
    const decoded = jwt.verify(token, getJwtSecret());
    req.user = decoded;
    return next();
  } catch {
    return res.status(401).json({ success: false, message: "Invalid or expired session token." });
  }
}

function requireAdmin(req, res, next) {
  fetchUser(req, res, () => {
    if (!req.user || req.user.role !== "admin") {
      return res.status(403).json({ success: false, message: "Admin privileges required." });
    }
    return next();
  });
}

module.exports = { signToken, fetchUser, requireAdmin, getJwtSecret };

