const express = require("express");
const { requireAdmin } = require("../middlewares/fetchUser");
const { adminAuth, getAdminAnalytics } = require("../controllers/authController");

const router = express.Router();

router.post("/register", adminAuth.register);
router.post("/login", adminAuth.login);
router.post("/logout", adminAuth.logout);
router.get("/me", requireAdmin, adminAuth.me);
router.get("/analytics", requireAdmin, getAdminAnalytics);

module.exports = router;

