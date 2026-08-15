const express = require("express");
const multer = require("multer");
const path = require("path");
const crypto = require("crypto");
const prisma = require("../lib/prisma");
const { ensureAuthenticated, ensureAdmin } = require("../config/passport");
const { pengajuanValidation, handleValidationErrors } = require("../middleware/validators");
const pengajuanService = require("../lib/services/pengajuanService");

const router = express.Router();

// Allowed extensions and MIME types
const allowedExts = [".jpg", ".jpeg", ".png", ".webp"];
const allowedMimes = ["image/jpeg", "image/png", "image/webp"];

// Konfigurasi multer untuk upload foto
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "public/img/upload/");
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!allowedExts.includes(ext)) {
      return cb(new Error("Ekstensi file tidak diizinkan. Gunakan JPG, JPEG, PNG, atau WEBP"), false);
    }
    if (file.originalname.length > 255) {
      return cb(new Error("Nama file terlalu panjang (maks 255 karakter)"), false);
    }
    cb(null, `foto_${crypto.randomUUID()}${ext}`);
  },
});

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  // Check both MIME type AND extension
  if (allowedMimes.includes(file.mimetype) && allowedExts.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error("File harus berupa gambar (JPG, JPEG, PNG, atau WEBP)"), false);
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 2 * 1024 * 1024, // 2MB limit
  },
});

// Halaman form pengajuan kependudukan (GET)
router.get("/", ensureAuthenticated, async (req, res) => {
  try {
    const { canSubmit, reason, pengajuanDitolak } = await pengajuanService.checkCanSubmit(req.user.id);

    if (!canSubmit) {
      if (reason === "already_penduduk") {
        req.flash("error", "Anda sudah terdaftar sebagai penduduk");
        return res.redirect("/dashboard");
      } else if (reason === "pending_exists") {
        req.flash("error", "Anda sudah memiliki pengajuan yang sedang diproses");
        return res.redirect("/pengajuan/status");
      } else if (reason === "already_approved") {
        req.flash("error", "Pengajuan Anda sudah disetujui");
        return res.redirect("/dashboard");
      }
    }

    res.render("pengajuan/form", {
      title: "Pengajuan Kependudukan - DataDesaKu",
      user: req.user,
      pengajuanDitolak,
      messages: req.flash(),
    });
  } catch (error) {
    console.error("Error loading pengajuan form:", error);
    req.flash("error", "Terjadi kesalahan saat memuat form");
    res.redirect("/dashboard");
  }
});

// Submit pengajuan kependudukan (POST)
router.post(
  "/",
  ensureAuthenticated,
  pengajuanValidation,
  handleValidationErrors("/pengajuan"),
  upload.single("foto"),
  async (req, res) => {
    try {
      const {
        nik,
        nama,
        alamat,
        umur,
        agama,
        tanggalLahir,
        jenisKelamin,
        pekerjaan,
        statusPerkawinan,
        tempatLahir,
        noTelepon,
        namaAyah,
        namaIbu,
      } = req.body;

      // Validasi foto
      if (!req.file) {
        req.flash("error", "Foto profil wajib diupload");
        return res.redirect("/pengajuan");
      }

      await pengajuanService.createPengajuan(req.user.id, {
        nik,
        nama,
        alamat,
        agama,
        tanggalLahir,
        jenisKelamin,
        pekerjaan,
        statusPerkawinan,
        tempatLahir,
        noTelepon,
        namaAyah,
        namaIbu,
        foto: req.file.filename,
      });

      req.flash(
        "success",
        "Pengajuan kependudukan berhasil dikirim! Mohon tunggu review dari admin.",
      );
      res.redirect("/pengajuan/status");
    } catch (error) {
      console.error("Error submitting pengajuan:", error);

      // Handle multer errors
      if (error.code === "LIMIT_FILE_SIZE") {
        req.flash("error", "Ukuran file foto terlalu besar. Maksimal 2MB");
      } else if (
        error.message &&
        error.message.includes("File harus berupa gambar")
      ) {
        req.flash("error", error.message);
      } else if (error.isOperational) {
        req.flash("error", error.message);
      } else {
        req.flash("error", "Terjadi kesalahan saat mengirim pengajuan");
      }
      res.redirect("/pengajuan");
    }
  },
);

// Halaman status pengajuan user
router.get("/status", ensureAuthenticated, async (req, res) => {
  try {
    const pengajuan = await pengajuanService.getPengajuanByUserId(req.user.id);

    res.render("pengajuan/status", {
      title: "Status Pengajuan - DataDesaKu",
      user: req.user,
      pengajuan,
      messages: req.flash(),
    });
  } catch (error) {
    console.error("Error loading status:", error);
    req.flash("error", "Terjadi kesalahan saat memuat status");
    res.redirect("/dashboard");
  }
});

// Hapus pengajuan yang ditolak
router.post("/delete", ensureAuthenticated, async (req, res) => {
  try {
    await pengajuanService.deletePengajuan(req.user.id);

    req.flash(
      "success",
      "Pengajuan berhasil dihapus. Anda dapat mengajukan kembali dengan data yang sudah diperbaiki.",
    );
    res.redirect("/dashboard");
  } catch (error) {
    console.error("Error deleting pengajuan:", error);
    if (error.isOperational) {
      req.flash("error", error.message);
    } else {
      req.flash("error", "Terjadi kesalahan saat menghapus pengajuan");
    }
    res.redirect("/pengajuan/status");
  }
});

module.exports = router;
