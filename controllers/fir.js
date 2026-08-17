const FIR = require("../models/fir");
const { getCoordinates } = require("../services/geocoding");

// Create FIR
exports.createFir = async (req, res) => {
  try {
    // multer handles multipart/form-data; ensure we have either body fields or files
    if (
      (!req.body || Object.keys(req.body).length === 0) &&
      (!req.files || req.files.length === 0)
    ) {
      return res.status(400).json({
        message: "Request body or files are required",
      });
    }

    // Helpful debug logs when requests fail during development
    console.log("createFir received body:", req.body);
    console.log("createFir received files:", req.files);

    let { latitude, longitude, incidentLocation } = req.body || {};

    // If reports was sent as JSON string (from FormData), parse it
    if (req.body && typeof req.body.reports === "string") {
      try {
        req.body.reports = JSON.parse(req.body.reports);
      } catch (e) {
        // leave as-is if parsing fails; validation will catch incorrect shape
        console.warn("Failed to parse reports JSON:", e.message);
      }
    }

    // Build evidence array from uploaded files (multer + cloudinary storage)
    if (req.files && req.files.length > 0) {
      // normalize file info into the schema shape
      const evidenceFromFiles = req.files.map((f) => {
        const relativeDiskPath =
          typeof f.path === "string" && f.path.includes("/uploads/")
            ? f.path.split("/uploads/")[1]
            : "";
        const diskUrl = relativeDiskPath
          ? `${req.protocol}://${req.get("host")}/uploads/${relativeDiskPath}`
          : "";
        const url =
          f.url ||
          f.secure_url ||
          f.location ||
          diskUrl ||
          f.path ||
          f.filename ||
          "";
        const public_id = f.filename || f.public_id || f.key || f.originalname || "";
        const fileType = (f.mimetype || "").startsWith("image")
          ? "image"
          : "video";
        return { url, public_id, fileType };
      });

      // attach evidence array to body so it gets saved
      req.body.evidence = evidenceFromFiles;
    }

    if ((!latitude || !longitude) && incidentLocation) {
      const coords = await getCoordinates(incidentLocation);
      latitude = coords.latitude;
      longitude = coords.longitude;
    }

    const firData = {
      ...req.body,
      latitude: latitude || 22.5726,
      longitude: longitude || 88.3639,
    };

    const fir = new FIR(firData);
    await fir.save();

    res.status(201).json({ message: "FIR created successfully", fir });
  } catch (err) {
    console.error("createFir error:", err);
    if (err.name === "ValidationError") {
      return res
        .status(400)
        .json({ message: "Validation error", error: err.message });
    }
    if (err.code === 11000) {
      return res
        .status(409)
        .json({ message: "Duplicate key error", error: err.message });
    }
    res.status(500).json({ message: "Error creating FIR", error: err.message });
  }
};

// Update FIR
exports.updateFir = async (req, res) => {
  try {
    if (!req.body) {
      return res.status(400).json({
        message: "Request body is required. Set Content-Type: application/json",
      });
    }

    const allowedFields = [
      "firNumber",
      "title",
      "description",
      "complainantName",
      "complainantPhone",
      "incidentDate",
      "incidentLocation",
      "latitude",
      "longitude",
      "status",
      "type",
      "evidence",
      "reports",
    ];

    const updates = {};
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    if (
      req.body.incidentLocation &&
      (!req.body.latitude || !req.body.longitude)
    ) {
      const coords = await getCoordinates(req.body.incidentLocation);
      updates.latitude = coords.latitude;
      updates.longitude = coords.longitude;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        message: "No valid fields provided for update",
      });
    }

    const updatedFir = await FIR.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });

    if (!updatedFir) {
      return res.status(404).json({ message: "FIR not found" });
    }

    res
      .status(200)
      .json({ message: "FIR updated successfully", fir: updatedFir });
  } catch (err) {
    console.error("updateFir error:", err);
    if (err.name === "ValidationError") {
      return res
        .status(400)
        .json({ message: "Validation error", error: err.message });
    }
    if (err.code === 11000) {
      return res
        .status(409)
        .json({ message: "Duplicate key error", error: err.message });
    }
    res.status(500).json({ message: "Error updating FIR", error: err.message });
  }
};

// Delete FIR
exports.deleteFir = async (req, res) => {
  try {
    const deletedFir = await FIR.findByIdAndDelete(req.params.id);

    if (!deletedFir) {
      return res.status(404).json({ message: "FIR not found" });
    }

    res.status(200).json({ message: "FIR deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: "Error deleting FIR", error: err.message });
  }
};

// Get All FIRs
exports.getFirs = async (req, res) => {
  try {
    const firs = await FIR.find().sort({ createdAt: -1 });
    res.status(200).json(firs);
  } catch (err) {
    res
      .status(500)
      .json({ message: "Error fetching FIRs", error: err.message });
  }
};

// Get FIR by ID
exports.getFirById = async (req, res) => {
  try {
    const fir = await FIR.findById(req.params.id);

    if (!fir) {
      return res.status(404).json({ message: "FIR not found" });
    }

    res.status(200).json(fir);
  } catch (err) {
    res.status(500).json({ message: "Error fetching FIR", error: err.message });
  }
};
