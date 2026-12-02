const express = require("express");
const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

const {
  getAllResults,
  getDetailedResult,
} = require("../controllers/resultController");

const router = express.Router();

router.get("/", authenticateToken, authorizeRoles("ADMIN", "INTERVIEWER"), getAllResults);
router.get("/:sessionId", authenticateToken, getDetailedResult);

module.exports = router;
