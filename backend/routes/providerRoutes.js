const express = require("express");
const router = express.Router();

const { protect, authorize } = require("../middleware/authMiddleware");
const upload = require("../config/upload");

const {
  applyProvider,
  getMyApplication,
  getVerifiedProviders,
  getApplications,
  updateApplicationStatus,
} = require("../controllers/providerController");

// List verified providers
router.get("/verified", protect, getVerifiedProviders);

// Provider submits application
router.post(
  "/apply",
  protect,
  authorize("provider"),
  upload.single("document"),
  applyProvider
);

// Provider views own latest application
router.get(
  "/my-application",
  protect,
  authorize("provider"),
  getMyApplication
);

// Admin views all applications
router.get(
  "/applications",
  protect,
  authorize("admin"),
  getApplications
);

// Admin approves or rejects application
router.patch(
  "/applications/:id",
  protect,
  authorize("admin"),
  updateApplicationStatus
);

module.exports = router;