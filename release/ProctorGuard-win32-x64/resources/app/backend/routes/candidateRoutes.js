const express = require("express");
const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

const {
  getCandidateExams,
  startExam,
  getExamSession,
  saveAnswer,
  submitExam,
  abortExamSession,
} = require("../controllers/sessionController");

const router = express.Router();

// All routes require CANDIDATE role
router.get("/exams", authenticateToken, authorizeRoles("CANDIDATE"), getCandidateExams);
router.post("/exams/:id/start", authenticateToken, authorizeRoles("CANDIDATE"), startExam);
router.get("/exam-sessions/:id", authenticateToken, authorizeRoles("CANDIDATE"), getExamSession);
router.post("/exam-sessions/:id/answers", authenticateToken, authorizeRoles("CANDIDATE"), saveAnswer);
router.post("/exam-sessions/:id/submit", authenticateToken, authorizeRoles("CANDIDATE"), submitExam);
router.post("/exam-sessions/:id/abort", authenticateToken, authorizeRoles("CANDIDATE"), abortExamSession);

module.exports = router;
