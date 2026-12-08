const express = require("express");
const { fetchUser } = require("../middlewares/fetchUser");
const {
  userAuth,
  updateProfile,
  changePassword,
  getNotifications,
  markNotificationsRead,
} = require("../controllers/authController");

const router = express.Router();

router.post("/register", userAuth.register);
router.post("/login", userAuth.login);
router.post("/logout", userAuth.logout);
router.get("/me", fetchUser, userAuth.me);
router.put("/profile", fetchUser, updateProfile);
router.put("/password", fetchUser, changePassword);
router.get("/notifications", fetchUser, getNotifications);
router.post("/notifications/read", fetchUser, markNotificationsRead);

module.exports = router;

