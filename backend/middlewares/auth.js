const jwt = require("jsonwebtoken");
const { userModel } = require("../models");

const auth = async (req, res, next) => {
  try {
    let token = req.header("Authorization");
    if (!token) {
      return res.status(401).json({ error: "No token provided" });
    }
    // Support "Bearer <token>" format
    if (token.startsWith("Bearer ")) {
      token = token.slice(7);
    }
    let decoded = jwt.verify(token, process.env.JWT_SECRET || "secret_key");
    let user = await userModel.findOne({ where: { id: decoded.userId } });
    if (!user) {
      return res.status(401).json({ error: "User not found" });
    }
    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
};

const adminOnly = (req, res, next) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ error: "Admin access required" });
  }
  next();
};

const staffOrAdmin = (req, res, next) => {
  if (req.user.role !== "staff" && req.user.role !== "admin") {
    return res.status(403).json({ error: "Staff or admin access required" });
  }
  next();
};

module.exports = { auth, adminOnly, staffOrAdmin };