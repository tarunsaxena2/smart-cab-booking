const express = require("express");
const fs = require("fs");
const path = require("path");
const multer = require("multer");
const db = require("../config/db");
const auth = require("../middleware/authMiddleware");
const role = require("../middleware/roleMiddleware");

const router = express.Router();
const REQUIRED_DOCS = ["LICENSE", "RC", "PUC", "INSURANCE"];
const uploadDir = path.join(__dirname, "../uploads/driver-docs");
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `driver_${req.user.id}_${Date.now()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ok = /\.(jpe?g|png|pdf)$/i.test(file.originalname);
    cb(ok ? null : new Error("Only JPG, PNG, or PDF files are allowed"), ok);
  },
});

router.post("/upload", auth, role("driver"), upload.single("document"), async (req, res, next) => {
  try {
    const docType = String(req.body.doc_type || "").toUpperCase();
    if (!REQUIRED_DOCS.includes(docType)) {
      return res.status(400).json({ success: false, message: "Invalid document type" });
    }
    if (!req.file) {
      return res.status(400).json({ success: false, message: "Document file is required" });
    }

    const fileUrl = `/uploads/driver-docs/${req.file.filename}`;
    const { rows } = await db.query(
      `INSERT INTO driver_documents (driver_id, doc_type, doc_number, file_url, expiry_date, status, rejection_reason, verified_by, verified_at, uploaded_at)
       VALUES ($1, $2, $3, $4, $5, 'PENDING', NULL, NULL, NULL, NOW())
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
      [req.user.id, docType, req.body.doc_number || null, fileUrl, req.body.expiry_date || null]
    );

    res.status(201).json({ success: true, message: `${docType} uploaded for admin verification`, document: rows[0] });
  } catch (err) {
    next(err);
  }
});

router.get("/my", auth, role("driver"), async (req, res, next) => {
  try {
    const { rows } = await db.query(
      `SELECT * FROM driver_documents WHERE driver_id = $1 ORDER BY doc_type`,
      [req.user.id]
    );
    const approved = new Set(rows.filter((d) => d.status === "APPROVED").map((d) => d.doc_type));
    const missing = REQUIRED_DOCS.filter((t) => !approved.has(t));
    res.json({ success: true, documents: rows, required: REQUIRED_DOCS, missing, isVerified: missing.length === 0 });
  } catch (err) {
    next(err);
  }
});

router.get("/admin", auth, role("admin"), async (req, res, next) => {
  try {
    const status = req.query.status ? String(req.query.status).toUpperCase() : "";
    const params = [];
    const where = status && ["PENDING", "APPROVED", "REJECTED"].includes(status) ? (params.push(status), "WHERE dd.status = $1") : "";
    const { rows } = await db.query(
      `SELECT dd.*, u.name AS driver_name, u.email AS driver_email
       FROM driver_documents dd
       JOIN users u ON u.id = dd.driver_id
       ${where}
       ORDER BY dd.uploaded_at DESC`,
      params
    );
    res.json({ success: true, documents: rows });
  } catch (err) {
    next(err);
  }
});

router.patch("/admin/:id/verify", auth, role("admin"), async (req, res, next) => {
  try {
    const status = String(req.body.status || "").toUpperCase();
    if (!["APPROVED", "REJECTED"].includes(status)) {
      return res.status(400).json({ success: false, message: "Status must be APPROVED or REJECTED" });
    }
    const reason = status === "REJECTED" ? (req.body.rejection_reason || "Document rejected") : null;
    const { rows } = await db.query(
      `UPDATE driver_documents
       SET status = $1, rejection_reason = $2, verified_by = $3, verified_at = NOW()
       WHERE id = $4
       RETURNING *`,
      [status, reason, req.user.id, req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ success: false, message: "Document not found" });
    res.json({ success: true, message: `Document ${status.toLowerCase()}`, document: rows[0] });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
