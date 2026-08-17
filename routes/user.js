const express = require("express");
const router = express.Router();

const userController = require("../controllers/user");
const { protect, authorizeRoles } = require("../middleware/user");

// Public routes
router.post("/signup", userController.signup);
router.post("/login", userController.login);

// Logged-in user profile
router.get("/me", protect, userController.me);

// User & Authorizer can access
router.get(
  "/dashboard",
  protect,
  authorizeRoles("user", "authorizer"),
  userController.dashboard,
);

router.get(
  "/home",
  protect,
  authorizeRoles("user", "authorizer"),
  userController.home,
);

router.get(
  "/emergency-sms",
  protect,
  authorizeRoles("user", "authorizer"),
  userController.emergencySMS,
);

// Authorizer only
router.get(
  "/",
  protect,
  authorizeRoles("authorizer"),
  userController.viewUsers,
);

module.exports = router;
