const express = require("express");
const {
  register,
  login,
  getMe,
  registerFace,
  verifyFace,
  logout,
} = require("../controllers/authController");
const { authenticateToken } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.get("/me", authenticateToken, getMe);
router.post("/logout", authenticateToken, logout);
router.post("/face/register", authenticateToken, registerFace);
router.post("/face/verify", authenticateToken, verifyFace);

module.exports = router;
