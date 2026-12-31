const express = require("express");
const path = require("path");
const multer = require("multer");
const router = express.Router();
const pool = require("../db"); // adjust if your pool export path differs
const { authenticate, authorize } = require("../middleware/auth"); // adjust to your auth middleware names

const REQUIRED_DOCS = ["LICENSE", "RC", "PUC", "INSURANCE"];

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, "../uploads/driver-docs")),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `driver_${req.user.id}_${Date.now()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|pdf/;
    const ok = allowed.test(path.extname(file.originalname).toLowerCase());
    cb(ok ? null : new Error("Only JPG, PNG, or PDF files allowed"), ok);
  },
});

// Driver: upload or re-upload a document
router.post(
  "/upload",
  authenticate,
  authorize("driver"),
  upload.single("document"),
  async (req, res, next) => {
    try {
      const { doc_type, doc_number, expiry_date } = req.body;
      if (!REQUIRED_DOCS.includes(doc_type)) {
        return res.status(400).json({ message: "Invalid document type" });
      }
      if (!req.file) {
        return res.status(400).json({ message: "Document file is required" });
      }

      const fileUrl = `/uploads/driver-docs/${req.file.filename}`;
      const result = await pool.query(
        `INSERT INTO driver_documents (driver_id, doc_type, doc_number, file_url, expiry_date, status, rejection_reason, uploaded_at)
         VALUES ($1, $2, $3, $4, $5, 'PENDING', NULL, NOW())
         ON CONFLICT (driver_id, doc_type)
         DO UPDATE SET
           doc_number = EXCLUDED.doc_number,
           file_url = EXCLUDED.file_url,
           expiry_date = EXCLUDED.expiry_date,
           status = 'PENDING',
           rejection_reason = NULL,
           verified_by = NULL,
           verified_at = NULL,
           uploaded_at = NOW()
         RETURNING *`,
        [req.user.id, doc_type, doc_number || null, fileUrl, expiry_date || null]
      );

      res.status(201).json({ document: result.rows[0] });
    } catch (err) {
      next(err);
    }
  }
);

// Driver: view own documents & overall verification status
router.get("/my", authenticate, authorize("driver"), async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT * FROM driver_documents WHERE driver_id = $1 ORDER BY doc_type`,
      [req.user.id]
    );
    const approvedCount = result.rows.filter((d) => d.status === "APPROVED").length;
    res.json({
      documents: result.rows,
      required: REQUIRED_DOCS,
      isVerified: approvedCount === REQUIRED_DOCS.length,
    });
  } catch (err) {
    next(err);
  }
});

// Admin: list all driver documents (filterable by ?status=PENDING)
router.get("/admin", authenticate, authorize("admin"), async (req, res, next) => {
  try {
    const { status } = req.query;
    const params = [];
    let where = "";
    if (status) {
      params.push(status.toUpperCase());
      where = "WHERE dd.status = $1";
    }
    const result = await pool.query(
      `SELECT dd.*, u.name AS driver_name, u.email AS driver_email
       FROM driver_documents dd
       JOIN users u ON u.id = dd.driver_id
       ${where}
       ORDER BY dd.uploaded_at DESC`,
      params
    );
    res.json({ documents: result.rows });
  } catch (err) {
    next(err);
  }
});

// Admin: approve or reject a single document
router.patch("/admin/:id/verify", authenticate, authorize("admin"), async (req, res, next) => {
  try {
    const { status, rejection_reason } = req.body;
    if (!["APPROVED", "REJECTED"].includes(status)) {
      return res.status(400).json({ message: "Status must be APPROVED or REJECTED" });
    }

    const result = await pool.query(
      `UPDATE driver_documents
       SET status = $1,
           rejection_reason = $2,
           verified_by = $3,
           verified_at = NOW()
       WHERE id = $4
       RETURNING *`,
      [status, status === "REJECTED" ? rejection_reason || "Document rejected" : null, req.user.id, req.params.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ message: "Document not found" });
    }
    res.json({ document: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

module.exports = router;