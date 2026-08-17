const geminiService = require("../services/geminiService");

exports.analyzeFirLocation = async (req, res) => {
  try {
    const fir = req.body;
    const analysis = await geminiService.analyzeFirLocation(fir);
    res.status(200).json({ success: true, analysis });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
