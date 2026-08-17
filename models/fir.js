const mongoose = require("mongoose");

const reportSchema = new mongoose.Schema({
  reportContent: {
    type: String,
    required: true,
  },
  generatedBy: {
    type: String,
    required: true,
  },
  reportDate: {
    type: Date,
    default: Date.now,
  },
});

const firReportSchema = new mongoose.Schema(
  {
    // FIR Details
    firNumber: {
      type: String,
      required: true,
      unique: true,
    },

    title: {
      type: String,
      required: true,
    },

    description: {
      type: String,
      required: true,
    },

    complainantName: {
      type: String,
      required: true,
    },

    complainantPhone: {
      type: String,
      required: true,
    },

    incidentDate: {
      type: Date,
      required: true,
    },

    incidentLocation: {
      type: String,
      required: true,
    },

    latitude: {
      type: Number,
      default: 22.5726,
    },

    longitude: {
      type: Number,
      default: 88.3639,
    },

    type: {
      type: String,
      enum: ["Theft", "Assault", "Fraud", "Other"],
      default: "Other",
    },

    status: {
      type: String,
      enum: ["Pending", "Investigating", "Closed"],
      default: "Pending",
    },

    // Evidence (Cloudinary URLs or local file paths)
    evidence: [
      {
        url: {
          type: String,
          required: true,
        },
        public_id: {
          type: String,
          required: true,
        },
        fileType: {
          type: String,
          enum: ["image", "video"],
          required: true,
        },
      },
    ],

    // Officer Updates
    reports: [reportSchema],
  },
  {
    timestamps: true,
  },
);

module.exports = mongoose.model("FIR", firReportSchema);
