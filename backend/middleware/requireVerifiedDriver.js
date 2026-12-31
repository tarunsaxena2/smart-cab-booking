const db = require("../config/db");

const REQUIRED_DOCS = ["LICENSE", "RC", "PUC", "INSURANCE"];

module.exports = async function requireVerifiedDriver(req, res, next) {
  try {
    if (!req.user?.id) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    const { rows } = await db.query(
      `SELECT DISTINCT doc_type FROM driver_documents WHERE driver_id = $1 AND status = 'APPROVED'`,
      [req.user.id]
    );
    const approved = new Set(rows.map((r) => r.doc_type));
    const missing = REQUIRED_DOCS.filter((t) => !approved.has(t));

    if (missing.length > 0) {
      return res.status(403).json({
        success: false,
        message: `Documents pending admin verification: ${missing.join(", ")}`,
        missing,
      });
    }
    next();
  } catch (err) {
    next(err);
  }
};
