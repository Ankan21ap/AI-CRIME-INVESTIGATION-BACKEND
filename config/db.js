const dns = require("dns");
const mongoose = require("mongoose");
const { seedAuthorizer } = require("../controllers/user");

// Use public DNS servers so mongodb+srv:// SRV lookups succeed even if local DNS refuses SRV queries
dns.setServers(["8.8.8.8", "1.1.1.1"]);

const connectdb = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_ATLAS_URL);
    console.log("MongoDB connected successfully");
    await seedAuthorizer(); // ensure authorizer account always exists
  } catch (err) {
    console.error("MongoDB connection failed:", err.message);
    process.exit(1);
  }
};

module.exports = connectdb;
