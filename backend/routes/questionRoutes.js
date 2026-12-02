const express = require("express");
const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

const {
  updateQuestion,
  deleteQuestion,
} = require("../controllers/questionController");

const router = express.Router();

router.put("/:id", authenticateToken, authorizeRoles("ADMIN"), updateQuestion);
router.delete("/:id", authenticateToken, authorizeRoles("ADMIN"), deleteQuestion);

module.exports = router;
