const dotenv = require("dotenv").config();
const express = require("express");
const app = express();
const mongoose = require("mongoose");
//  dotenv = require("dotenv");
const fs = require("fs");
const path = require("path");
const cunnectdb = require("./config/db");
const userRoutes = require("./routes/user");
const firRoutes = require("./routes/fir");
const aiRoutes = require("./routes/ai");
const chartRoutes = require("./routes/chatroutes");
const reportRoutes = require("./routes/report");

// dotenv.config();

const uploadsDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Custom CORS middleware
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header(
    "Access-Control-Allow-Headers",
    "Origin, X-Requested-With, Content-Type, Accept, Authorization",
  );
  res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  if (req.method === "OPTIONS") {
    return res.sendStatus(200);
  }
  next();
});

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/uploads", express.static(uploadsDir));

cunnectdb();

app.get("/", (req, res) => {
  res.send("backend is running");
});

app.use("/users", userRoutes);
// app.use("/firs", firRoutes);
app.use("/api/fir", firRoutes);
app.use("/ai", aiRoutes);
app.use("/chat", chartRoutes);
app.use("/api/report", reportRoutes);

// Global error handler to catch middleware errors (e.g. multer/cloudinary)
app.use((err, req, res, next) => {
  console.error("Unhandled error:", err);
  const status = err.status || 500;
  const payload = {
    message: err.message || "Internal Server Error",
  };
  if (process.env.NODE_ENV !== "production") {
    payload.stack = err.stack;
  }
  res.status(status).json(payload);
});

const port = 4000;
app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
