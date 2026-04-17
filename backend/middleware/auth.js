const admin = require("../firebaseAdmin");
const { pool } = require("../db");

// Verify Firebase token and attach MySQL user to req.user
const authenticate = async (req, res, next) => {
  const token = req.headers.authorization?.split("Bearer ")[1];
  if (!token) return res.status(401).json({ error: "No token provided" });

  try {
    const decoded = await admin.auth().verifyIdToken(token);
    const [rows] = await pool.query("SELECT * FROM Users WHERE email = ?", [decoded.email]);
    if (rows.length === 0) return res.status(401).json({ error: "User not found in database" });
    req.user = rows[0];
    next();
  } catch (err) {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
};

// Only allow teachers through
const requireTeacher = (req, res, next) => {
  if (req.user?.role !== "teacher") {
    return res.status(403).json({ error: "Teacher access required" });
  }
  next();
};

module.exports = { authenticate, requireTeacher };
