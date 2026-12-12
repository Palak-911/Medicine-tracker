const jwt = require("jsonwebtoken");
const User = require("../models/User");

// Generate JWT token
const generateToken = (id, role) => {
  return jwt.sign({ id, role }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });
};

// Format user object returned to client (never include password)
const formatUserResponse = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
  organizationType: user.organizationType,
  address: user.address,
  createdAt: user.createdAt,
});

// @desc    Register a new user (Donor or Receiver)
// @route   POST /api/auth/register
// @access  Public
const registerUser = async (req, res) => {
  try {
    const { name, email, password, phone, role, organizationType, address } = req.body;

    if (!name || !email || !password || !phone || !address) {
      return res.status(400).json({ message: "Please fill in all required fields" });
    }

    const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
    if (existingUser) {
      return res.status(400).json({ message: "User already exists with this email" });
    }

    // Only allow 'donor' or 'receiver' on public registration
    const allowedRoles = ["donor", "receiver"];
    const assignedRole = allowedRoles.includes(role) ? role : "donor";

    const user = await User.create({
      name,
      email,
      password,
      phone,
      role: assignedRole,
      organizationType: organizationType || "individual",
      address,
    });

    const token = generateToken(user._id, user.role);

    return res.status(201).json({
      message: "Registration successful",
      token,
      user: formatUserResponse(user),
    });
  } catch (error) {
    return res.status(500).json({ message: error.message || "Server error during registration" });
  }
};

// @desc    Login user and return JWT
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select("+password");
    if (!user) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const token = generateToken(user._id, user.role);

    return res.status(200).json({
      message: "Login successful",
      token,
      user: formatUserResponse(user),
    });
  } catch (error) {
    return res.status(500).json({ message: error.message || "Server error during login" });
  }
};

// @desc    Get current logged-in user
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res) => {
  return res.status(200).json({
    user: formatUserResponse(req.user),
  });
};

module.exports = { registerUser, loginUser, getMe };
