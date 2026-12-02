const express = require("express");
const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

const {
  logProctoringEvent,
  getProctoringEvents,
  getAuditLogs,
} = require("../controllers/proctoringController");

const router = express.Router();

// Any authenticated session / proctoring tracker can log events
router.post("/events", authenticateToken, logProctoringEvent);

// Admin log viewing
router.get("/events", authenticateToken, authorizeRoles("ADMIN"), getProctoringEvents);
router.get("/audit-logs", authenticateToken, authorizeRoles("ADMIN"), getAuditLogs);

module.exports = router;
