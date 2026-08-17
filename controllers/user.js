const jwt = require("jsonwebtoken");
const User = require("../models/user.js");

const allowedRoles = new Set(["user", "authorizer"]);

const generateToken = (user) => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT secret is not configured");
  }

  return jwt.sign(
    { id: user._id.toString(), role: user.role },
    process.env.JWT_SECRET,
    {
      expiresIn: "5d",
    },
  );
};

const safeUser = (user) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  role: user.role,
});

exports.signup = async (req, res) => {
  try {
    const { name, email, password, role = "user" } = req.body;

    if (!name || !email || !password) {
      return res
        .status(400)
        .json({ message: "Name, email, and password are required" });
    }

    if (!allowedRoles.has(role)) {
      return res.status(400).json({ message: "Invalid role selected" });
    }

    const existingUser = await User.findOne({
      email: email.toLowerCase().trim(),
    });
    if (existingUser) {
      return res.status(400).json({ message: "Email already exists" });
    }

    const newUser = await User.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
      role,
    });

    const token = generateToken(newUser);
    return res.status(201).json({
      message: "User created successfully",
      token,
      user: safeUser(newUser),
    });
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(400).json({
        message: "Email already exists",
      });
    }

    if (err?.name === "ValidationError") {
      return res.status(400).json({
        message: Object.values(err.errors)
          .map((error) => error.message)
          .join(", "),
      });
    }

    return res.status(500).json({
      message: "Error creating user",
      error: err.message,
    });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password, role } = req.body;

    if (!email || !password) {
      return res
        .status(400)
        .json({ message: "Email and password are required" });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) {
      return res.status(400).json({ message: "Invalid email or password" });
    }

    if (role && user.role !== role) {
      return res
        .status(403)
        .json({ message: "This account does not have that role" });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid email or password" });
    }

    const token = generateToken(user);
    return res.json({
      message: "Login successful",
      token,
      user: safeUser(user),
    });
  } catch (err) {
    return res.status(500).json({
      message: "Error logging in",
      error: err.message,
    });
  }
};

exports.viewUsers = async (req, res) => {
  try {
    const users = await User.find().select("-password").sort({ createdAt: -1 });
    return res.status(200).json({
      message: "Users fetched successfully",
      users,
    });
  } catch (err) {
    return res.status(500).json({
      message: "Error fetching users",
      error: err.message,
    });
  }
};

exports.me = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    return res.status(200).json({
      message: "Current user fetched successfully",
      user,
    });
  } catch (err) {
    return res.status(500).json({
      message: "Error fetching current user",
      error: err.message,
    });
  }
};
exports.dashboard = (req, res) => {
  res.status(200).json({
    message: "Dashboard page",
    user: req.user,
  });
};

exports.home = (req, res) => {
  res.status(200).json({
    message: "Home page",
  });
};

exports.emergencySMS = (req, res) => {
  res.status(200).json({
    message: "Emergency SMS page",
  });
};

// Seeds the authorizer account from .env on server boot
exports.seedAuthorizer = async () => {
  const email = process.env.AUTHORIZER_EMAIL;
  const password = process.env.AUTHORIZER_PASSWORD;

  if (!email || !password) {
    console.warn("⚠️  AUTHORIZER_EMAIL / AUTHORIZER_PASSWORD not set in .env — skipping seed.");
    return;
  }

  try {
    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      console.log(`✅ Authorizer already exists: ${email}`);
      return;
    }

    await User.create({
      name: "West Bengal Police",
      email: email.toLowerCase().trim(),
      password,
      role: "authorizer",
    });

    console.log(`✅ Authorizer account seeded: ${email}`);
  } catch (err) {
    console.error("❌ Failed to seed authorizer:", err.message);
  }
};
