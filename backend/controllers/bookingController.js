
const Booking = require("../models/Booking");
const Notification = require("../models/Notification");

// Customer creates booking
exports.createBooking = async (req, res) => {
  try {
    const { service, description, address, scheduledAt, price, provider } =
      req.body;

    if (!service || !description || !address || !scheduledAt) {
      return res.status(400).json({
        message: "Please provide all required fields",
      });
    }

    if (new Date(scheduledAt) <= new Date()) {
      return res.status(400).json({
        message: "Booking date must be in the future",
      });
    }

    const booking = await Booking.create({
      customer: req.user._id,
      provider: provider || null,
      service,
      description,
      address,
      scheduledAt,
      price: price || 0,
      history: [
        {
          status: "pending",
          changedBy: req.user._id,
          note: "Booking created",
        },
      ],
    });

    res.status(201).json({
      message: "Booking created successfully",
      booking,
    });
  } catch (error) {
    res.status(500).json({
      message: "Booking creation failed",
      error: error.message,
    });
  }
};

// Customer and provider view their bookings
exports.getMyBookings = async (req, res) => {
  try {
    const filter =
      req.user.role === "customer"
        ? { customer: req.user._id }
        : { provider: req.user._id };

    const bookings = await Booking.find(filter)
      .populate("customer", "name email")
      .populate("provider", "name email")
      .sort({ createdAt: -1 });

    res.json({ bookings });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch bookings",
      error: error.message,
    });
  }
};

// Provider updates booking status
exports.updateBookingStatus = async (req, res) => {
  try {
    const { status, note } = req.body;

    const allowedStatuses = [
      "accepted",
      "in_progress",
      "completed",
      "cancelled",
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: "Invalid booking status",
      });
    }

    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({
        message: "Booking not found",
      });
    }

    const isCustomer = booking.customer.toString() === req.user._id.toString();
    const isProvider =
      booking.provider &&
      booking.provider.toString() === req.user._id.toString();

    if (!isProvider && !(isCustomer && status === "cancelled")) {
      return res.status(403).json({
        message: "You cannot update this booking",
      });
    }

    const transitions = {
      pending: ["accepted", "cancelled"],
      accepted: ["in_progress", "cancelled"],
      in_progress: ["completed", "cancelled"],
      completed: [],
      cancelled: [],
    };

    if (!transitions[booking.status].includes(status)) {
      return res.status(400).json({
        message: "This status transition is not allowed",
      });
    }

    booking.status = status;

    booking.history.push({
      status,
      changedBy: req.user._id,
      note: note || `Booking ${status}`,
    });

    await booking.save();

    const notifyUserId = isCustomer ? booking.provider : booking.customer;
    if (notifyUserId) {
      await Notification.create({
        user: notifyUserId,
        message: `Booking for "${booking.service}" is now ${status.replace("_", " ")}.`,
        type: "booking",
        booking: booking._id,
      });
    }

    res.json({
      message: "Booking status updated successfully",
      booking,
    });
  } catch (error) {
    res.status(500).json({
      message: "Status update failed",
      error: error.message,
    });
  }
};

 // Provider views available bookings
exports.getAvailableBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({
      status: "pending",
      provider: null,
    })
      .populate("customer", "name email phone")
      .sort({ createdAt: -1 });

    res.json({
      message: "Available bookings fetched successfully",
      bookings,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch available bookings",
      error: error.message,
    });
  }
};

 // Provider accepts an available booking
exports.acceptBooking = async (req, res) => {
  try {
    const booking = await Booking.findOneAndUpdate(
      {
        _id: req.params.id,
        status: "pending",
        provider: null,
      },
      {
        $set: {
          provider: req.user._id,
          status: "accepted",
        },
        $push: {
          history: {
            status: "accepted",
            changedBy: req.user._id,
            note: "Provider accepted the booking",
          },
        },
      },
      { returnDocument: "after", runValidators: true }
    );

    if (!booking) {
      return res.status(409).json({
        message: "Booking is unavailable or already accepted",
      });
    }

    await Notification.create({
      user: booking.customer,
      message: `Your "${booking.service}" booking has been accepted by a provider!`,
      type: "booking",
      booking: booking._id,
    });

    res.json({
      message: "Booking accepted successfully",
      booking,
    });
  } catch (error) {
    res.status(500).json({
      message: "Booking acceptance failed",
      error: error.message,
    });
  }
};
// Get booking details and status history
exports.getBookingDetails = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate("customer", "name email phone")
      .populate("provider", "name email phone")
      .populate("history.changedBy", "name role");

    if (!booking) {
      return res.status(404).json({
        message: "Booking not found",
      });
    }

    const isCustomer =
      booking.customer._id.toString() === req.user._id.toString();

    const isProvider =
      booking.provider &&
      booking.provider._id.toString() === req.user._id.toString();

    if (!isCustomer && !isProvider && req.user.role !== "admin") {
      return res.status(403).json({
        message: "Access denied",
      });
    }

    res.json({
      message: "Booking details fetched successfully",
      booking,
      history: booking.history,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch booking details",
      error: error.message,
    });
  }
};

// Admin views all platform bookings
exports.getAllBookings = async (req, res) => {
  try {
    const bookings = await Booking.find()
      .populate("customer", "name email phone")
      .populate("provider", "name email phone")
      .sort({ createdAt: -1 });

    res.json({ bookings });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch all bookings",
      error: error.message,
    });
  }
};