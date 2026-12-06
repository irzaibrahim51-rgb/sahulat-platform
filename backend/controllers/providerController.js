const ProviderApplication = require("../models/ProviderApplication");
const User = require("../models/User");
const Notification = require("../models/Notification");

// Submit Provider Application
exports.applyProvider = async (req, res) => {
  try {
    const { service, experience, description } = req.body;

    if (!service || experience === undefined || !description) {
      return res.status(400).json({
        message: "All fields are required",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        message: "Document is required",
      });
    }

    const existingApplication = await ProviderApplication.findOne({
      user: req.user._id,
      status: "pending",
    });

    if (existingApplication) {
      return res.status(409).json({
        message: "You already have a pending application",
      });
    }

    const application = await ProviderApplication.create({
      user: req.user._id,
      service,
      experience,
      description,
      document: req.file.filename,
    });

    res.status(201).json({
      message: "Provider application submitted successfully",
      application,
    });
  } catch (error) {
    res.status(500).json({
      message: "Application submission failed",
      error: error.message,
    });
  }
};

// Provider: View Own Latest Application
exports.getMyApplication = async (req, res) => {
  try {
    const application = await ProviderApplication.findOne({
      user: req.user._id,
    }).sort({ createdAt: -1 });

    res.json({ application });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch your application",
      error: error.message,
    });
  }
};

// Public/Customer: List Verified Providers
exports.getVerifiedProviders = async (req, res) => {
  try {
    const providers = await User.find({
      role: "provider",
      isVerified: true,
    }).select("name email phone isVerified");

    res.json({ providers });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch providers",
      error: error.message,
    });
  }
};

// Admin: View All Applications
exports.getApplications = async (req, res) => {
  try {
    const applications = await ProviderApplication.find()
      .populate("user", "name email phone isVerified")
      .sort({ createdAt: -1 });

    res.json({ applications });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch applications",
      error: error.message,
    });
  }
};

// Admin: Approve or Reject Application
exports.updateApplicationStatus = async (req, res) => {
  try {
    const { status } = req.body;

    if (!["approved", "rejected"].includes(status)) {
      return res.status(400).json({
        message: "Status must be approved or rejected",
      });
    }

    const application = await ProviderApplication.findByIdAndUpdate(
      req.params.id,
      { status },
      { returnDocument: "after", runValidators: true }
    ).populate("user", "name email isVerified");

    if (!application) {
      return res.status(404).json({
        message: "Application not found",
      });
    }

    if (application.user) {
      await User.findByIdAndUpdate(application.user._id, {
        isVerified: status === "approved",
      });

      await Notification.create({
        user: application.user._id,
        message:
          status === "approved"
            ? `Your provider application for ${application.service} has been approved!`
            : `Your provider application for ${application.service} was rejected.`,
        type: "application",
      });
    }

    res.json({
      message: `Application ${status} successfully`,
      application,
    });
  } catch (error) {
    res.status(500).json({
      message: "Status update failed",
      error: error.message,
    });
  }
};