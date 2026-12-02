const express = require("express");
const {
  authorizeClient,
  heartbeat,
  logEvent,
  completeLockdown,
  downloadClient,
  launchLocalClient,
  checkEnvironment,
  closeProhibitedApps,
} = require("../controllers/lockdownController");

const router = express.Router();

// Windows Lockdown Client endpoints
router.post("/authorize", authorizeClient);
router.post("/heartbeat", heartbeat);
router.post("/event", logEvent);
router.post("/complete", completeLockdown);
router.get("/download", downloadClient);
router.post("/launch-local", launchLocalClient);

// Pre-exam Readiness & Live Monitoring endpoints
router.get("/check-environment", checkEnvironment);
router.post("/close-prohibited", closeProhibitedApps);

module.exports = router;
