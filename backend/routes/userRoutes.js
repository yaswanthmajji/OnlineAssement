const express = require("express");

const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/admin", authenticateToken, authorizeRoles("ADMIN"), (req, res) => {
  res.json({
    message: "Welcome Admin",
    user: req.user,
  });
});

router.get(
  "/candidate",
  authenticateToken,
  authorizeRoles("CANDIDATE"),
  (req, res) => {
    res.json({
      message: "Welcome Candidate",
      user: req.user,
    });
  },
);

router.get(
  "/interviewer",
  authenticateToken,
  authorizeRoles("INTERVIEWER"),
  (req, res) => {
    res.json({
      message: "Welcome Interviewer",
      user: req.user,
    });
  },
);

module.exports = router;
