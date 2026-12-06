
const express = require("express");
const router = express.Router();

const { protect, authorize } = require("../middleware/authMiddleware");

const {
  createBooking,
  getMyBookings,
  updateBookingStatus,
  getAvailableBookings,
  acceptBooking,
  getBookingDetails,
  getAllBookings,
} = require("../controllers/bookingController");

// Customer creates booking
router.post(
  "/",
  protect,
  authorize("customer"),
  createBooking
);

// Customer and provider view their bookings
router.get(
  "/my",
  protect,
  authorize("customer", "provider"),
  getMyBookings
);

// Provider views available jobs
router.get(
  "/available",
  protect,
  authorize("provider"),
  getAvailableBookings
);
// Admin views all bookings
router.get(
  "/all",
  protect,
  authorize("admin"),
  getAllBookings
);

// Provider accepts a booking
router.patch(
  "/:id/accept",
  protect,
  authorize("provider"),
  acceptBooking
);
// View booking details and tracking history
router.get(
  "/:id",
  protect,
  authorize("customer", "provider", "admin"),
  getBookingDetails
);
// Provider or customer updates booking status
router.patch(
  "/:id/status",
  protect,
  authorize("customer", "provider"),
  updateBookingStatus
);

module.exports = router;
