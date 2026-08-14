/**
 * DataDesaKu - Upload Configuration
 * Centralized Multer config to reduce code duplication
 */

const multer = require("multer");
const path = require("path");
const { MAX_FILE_SIZE } = require("./validators");

const UPLOAD_DIR = "public/img/upload/";

// Allowed image extensions whitelist
const ALLOWED_EXTENSIONS = [".jpg", ".jpeg", ".png"];

// ============================================
// Storage Factories
// ============================================

/**
 * Create storage for pengajuan foto upload
 * Filename: foto_{timestamp}_{userId}.{ext}
 */
const createPengajuanStorage = () =>
  multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, UPLOAD_DIR);
    },
    filename: (req, file, cb) => {
      const timestamp = Date.now();
      const ext = path.extname(file.originalname).toLowerCase();
      cb(null, `foto_${timestamp}_${req.user.id}${ext}`);
    },
  });

/**
 * Create storage for penduduk foto upload
 * Filename: penduduk_{timestamp}_{id}.{ext}
 */
const createPendudukStorage = () =>
  multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, UPLOAD_DIR);
    },
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      cb(null, `penduduk_${Date.now()}_${req.params.id || "new"}${ext}`);
    },
  });

// ============================================
// File Filter (shared)
// ============================================

const imageFileFilter = (req, file, cb) => {
  // Check MIME type
  if (!file.mimetype.startsWith("image/")) {
    return cb(
      new Error("File harus berupa gambar (JPG, JPEG, PNG)"),
      false,
    );
  }

  // Check extension whitelist
  const ext = path.extname(file.originalname).toLowerCase();
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    return cb(
      new Error("Ekstensi file tidak diizinkan. Gunakan JPG, JPEG, atau PNG"),
      false,
    );
  }

  cb(null, true);
};

// ============================================
// Pre-configured Multer Instances
// ============================================

const uploadPengajuanFoto = multer({
  storage: createPengajuanStorage(),
  fileFilter: imageFileFilter,
  limits: { fileSize: MAX_FILE_SIZE },
});

const uploadPendudukFoto = multer({
  storage: createPendudukStorage(),
  fileFilter: imageFileFilter,
  limits: { fileSize: MAX_FILE_SIZE },
});

// ============================================
// Exports
// ============================================

module.exports = {
  UPLOAD_DIR,
  ALLOWED_EXTENSIONS,
  imageFileFilter,
  uploadPengajuanFoto,
  uploadPendudukFoto,
};
