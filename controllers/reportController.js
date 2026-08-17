const FIR = require("../models/fir");
const SummaryReport = require("../models/report");
const { summarizeFIRReport } = require("../services/geminiService");

// Generate AI Summary for a FIR
exports.generateSummary = async (req, res) => {
  try {
    const { firId } = req.body;

    if (!firId) {
      return res.status(400).json({ message: "firId is required" });
    }

    // Fetch the FIR from the database
    const fir = await FIR.findById(firId);
    if (!fir) {
      return res.status(404).json({ message: "FIR not found" });
    }

    // Send FIR data to Gemini AI for summarization
    const summaryText = await summarizeFIRReport(fir);

    // Save the summary to the database
    const report = new SummaryReport({
      firId: fir._id,
      firNumber: fir.firNumber,
      summaryText,
      generatedBy: req.user?.name || req.user?.email || "Officer",
    });

    await report.save();

    res.status(201).json({
      message: "Summary generated successfully",
      report,
    });
  } catch (err) {
    console.error("generateSummary error:", err);
    res.status(500).json({
      message: "Error generating summary",
      error: err.message,
    });
  }
};

// Get All Summaries
exports.getAllReports = async (req, res) => {
  try {
    const reports = await SummaryReport.find()
      .populate("firId", "firNumber title type status incidentLocation")
      .sort({ createdAt: -1 });

    res.status(200).json(reports);
  } catch (err) {
    res.status(500).json({
      message: "Error fetching reports",
      error: err.message,
    });
  }
};

// Get Summary by ID
exports.getReportById = async (req, res) => {
  try {
    const report = await SummaryReport.findById(req.params.id).populate(
      "firId",
      "firNumber title type status incidentLocation description complainantName",
    );

    if (!report) {
      return res.status(404).json({ message: "Report not found" });
    }

    res.status(200).json(report);
  } catch (err) {
    res.status(500).json({
      message: "Error fetching report",
      error: err.message,
    });
  }
};

// Delete Summary
exports.deleteReport = async (req, res) => {
  try {
    const deleted = await SummaryReport.findByIdAndDelete(req.params.id);

    if (!deleted) {
      return res.status(404).json({ message: "Report not found" });
    }

    res.status(200).json({ message: "Report deleted successfully" });
  } catch (err) {
    res.status(500).json({
      message: "Error deleting report",
      error: err.message,
    });
  }
};
