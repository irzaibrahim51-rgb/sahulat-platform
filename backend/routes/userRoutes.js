const express = require("express");
const router = express.Router();

const { protect, authorize } = require("../middleware/authMiddleware");

// Logged-in User
router.get("/me", protect, (req, res) => {
  res.json({
    message: "Protected route accessed successfully",
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      phone: req.user.phone,
      role: req.user.role,
      isVerified: req.user.isVerified,
    },
  });
});

// Customer Only Route
router.get(
  "/customer",
  protect,
  authorize("customer"),
  (req, res) => {
    res.json({
      message: "Welcome Customer!",
    });
  }
);

// Provider Only Route
router.get(
  "/provider",
  protect,
  authorize("provider"),
  (req, res) => {
    res.json({
      message: "Welcome Provider!",
    });
  }
);
// Admin Only Route
router.get(
  "/admin",
  protect,
  authorize("admin"),
  (req, res) => {
    res.json({
      message: "Welcome Admin!",
      admin: req.user.name,
    });
  }
);
module.exports = router;