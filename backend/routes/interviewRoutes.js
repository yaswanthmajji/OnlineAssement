const express = require("express");
const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

const {
  searchCandidates,
  createInterview,
  getInterviews,
  getInterviewById,
  verifyInterviewCandidate,
  submitEvaluation,
} = require("../controllers/interviewController");

const router = express.Router();

// Candidate search (for interviewers / admins)
router.get("/candidates/search", authenticateToken, authorizeRoles("INTERVIEWER", "ADMIN"), searchCandidates);

// Interview CRUD & details
router.post("/", authenticateToken, authorizeRoles("INTERVIEWER", "ADMIN"), createInterview);
router.get("/", authenticateToken, getInterviews);
router.get("/:id", authenticateToken, getInterviewById);

// Candidate face verification for entering interview
router.post("/:id/verify", authenticateToken, authorizeRoles("CANDIDATE"), verifyInterviewCandidate);

// Interviewer evaluation submission
router.post("/:id/evaluation", authenticateToken, authorizeRoles("INTERVIEWER", "ADMIN"), submitEvaluation);

module.exports = router;
