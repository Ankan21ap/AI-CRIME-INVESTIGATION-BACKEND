const express = require("express");
const router = express.Router();
const reportController = require("../controllers/reportController");
const { protect } = require("../middleware/user");

// All report routes require authentication
router.post("/summarize", protect, reportController.generateSummary);
router.get("/", protect, reportController.getAllReports);
router.get("/:id", protect, reportController.getReportById);
router.delete("/:id", protect, reportController.deleteReport);

module.exports = router;
