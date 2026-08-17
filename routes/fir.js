const express = require("express");
const router = express.Router();
const firController = require("../controllers/fir");
const upload = require("../middleware/upload");
const { createFir } = require("../controllers/fir");
const { protect } = require("../middleware/user");

// Public route for the homepage map
router.get("/public", firController.getFirs);

// All other FIR routes require authentication
router.get("/", protect, firController.getFirs);       // all FIRs
router.get("/:id", protect, firController.getFirById); // one FIR

router.put("/:id", protect, firController.updateFir);
router.delete("/:id", protect, firController.deleteFir);
router.post("/create", protect, upload.array("evidence", 5), createFir);

module.exports = router;
