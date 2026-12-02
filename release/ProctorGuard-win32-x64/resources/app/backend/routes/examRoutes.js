const express = require("express");
const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

const {
  createExam,
  getExams,
  getExamById,
  updateExam,
  scheduleExam,
  publishExam,
  deleteExam,
  getAdminStats,
} = require("../controllers/examController");

const {
  getExamQuestions,
  createQuestionForExam,
  reorderQuestions,
} = require("../controllers/questionController");

const router = express.Router();

// Admin Stats
router.get("/stats", authenticateToken, authorizeRoles("ADMIN"), getAdminStats);

// Admin Exam CRUD
router.post("/", authenticateToken, authorizeRoles("ADMIN"), createExam);
router.get("/", authenticateToken, authorizeRoles("ADMIN", "INTERVIEWER"), getExams);
router.get("/:id", authenticateToken, getExamById);
router.put("/:id", authenticateToken, authorizeRoles("ADMIN"), updateExam);
router.delete("/:id", authenticateToken, authorizeRoles("ADMIN"), deleteExam);

// Scheduling and Publishing
router.put("/:id/schedule", authenticateToken, authorizeRoles("ADMIN"), scheduleExam);
router.post("/:id/publish", authenticateToken, authorizeRoles("ADMIN"), publishExam);

// Question Management under Exam
router.get("/:examId/questions", authenticateToken, getExamQuestions);
router.post("/:examId/questions", authenticateToken, authorizeRoles("ADMIN"), createQuestionForExam);
router.put("/:examId/questions/reorder", authenticateToken, authorizeRoles("ADMIN"), reorderQuestions);

module.exports = router;
