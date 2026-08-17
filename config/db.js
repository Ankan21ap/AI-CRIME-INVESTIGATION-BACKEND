const mongoose = require("mongoose");
const { seedAuthorizer } = require("../controllers/user");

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
