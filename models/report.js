const mongoose = require("mongoose");

const summaryReportSchema = new mongoose.Schema(
  {
    firId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "FIR",
      required: true,
    },

    firNumber: {
      type: String,
      required: true,
    },

    summaryText: {
      type: String,
      required: true,
    },

    generatedBy: {
      type: String,
      default: "Gemini AI",
    },

    generatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  },
);

module.exports = mongoose.model("SummaryReport", summaryReportSchema);
