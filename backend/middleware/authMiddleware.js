const jwt = require("jsonwebtoken");

const db = require("../config/db");

const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Access denied. No token provided.",
      });
    }

    const token = authHeader.split(" ")[1];

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const { rows } = await db.query("SELECT role, is_active FROM users WHERE id=$1", [decoded.id]);
    if (!rows[0] || rows[0].is_active === false) {
      return res.status(401).json({ success: false, message: "Account blocked ya maujood nahi" });
    }

    req.user = { ...decoded, role: rows[0].role };

    next();

  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token",
    });
  }
};

module.exports = authMiddleware;