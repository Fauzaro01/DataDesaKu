const express = require("express");
const multer = require("multer");
const path = require("path");
const crypto = require("crypto");
const prisma = require("../lib/prisma");
const { ensureAuthenticated, ensureAdmin } = require("../config/passport");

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
    // Cek apakah user sudah menjadi penduduk
    const existingPenduduk = await prisma.penduduk.findFirst({
      where: { userId: req.user.id },
    });

    if (existingPenduduk) {
      req.flash("error", "Anda sudah terdaftar sebagai penduduk");
      return res.redirect("/dashboard");
    }

    // Ambil pengajuan terakhir user
    const latestPengajuan = await prisma.pengajuanPenduduk.findFirst({
      where: { userId: req.user.id },
      orderBy: { createdAt: "desc" },
    });

    if (latestPengajuan) {
      if (latestPengajuan.status === "PENDING") {
        req.flash(
          "error",
          "Anda sudah memiliki pengajuan yang sedang diproses",
        );
        return res.redirect("/pengajuan/status");
      } else if (latestPengajuan.status === "DISETUJUI") {
        req.flash("error", "Pengajuan Anda sudah disetujui");
        return res.redirect("/dashboard");
      }
      // Status DITOLAK: boleh mengajukan kembali
    }

    res.render("pengajuan/form", {
      title: "Pengajuan Kependudukan - DataDesaKu",
      user: req.user,
      // Kirim info pengajuan ditolak agar form bisa menampilkan info
      pengajuanDitolak:
        latestPengajuan?.status === "DITOLAK" ? latestPengajuan : null,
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

      // Validasi input
      if (
        !nik ||
        !nama ||
        !alamat ||
        !tanggalLahir ||
        !jenisKelamin ||
        !agama ||
        !statusPerkawinan ||
        !pekerjaan ||
        !tempatLahir
      ) {
        req.flash("error", "Semua field wajib harus diisi");
        return res.redirect("/pengajuan");
      }

      // Validasi foto
      if (!req.file) {
        req.flash("error", "Foto profil wajib diupload");
        return res.redirect("/pengajuan");
      }

      // Validasi NIK
      if (!/^\d{16}$/.test(nik)) {
        req.flash("error", "NIK harus 16 digit angka");
        return res.redirect("/pengajuan");
      }

      // Cek apakah NIK sudah digunakan (kecuali oleh pengajuan yang DITOLAK milik user ini)
      const existingNIK = await prisma.pengajuanPenduduk.findFirst({
        where: {
          nik: nik,
          NOT: {
            AND: [{ userId: req.user.id }, { status: "DITOLAK" }],
          },
        },
      });

      const existingNIKPenduduk = await prisma.penduduk.findFirst({
        where: { nik: nik },
      });

      if (existingNIK || existingNIKPenduduk) {
        req.flash("error", "NIK sudah terdaftar dalam sistem");
        return res.redirect("/pengajuan");
      }

      // Cek pengajuan user yang masih pending
      const existingUserPengajuan = await prisma.pengajuanPenduduk.findFirst({
        where: {
          userId: req.user.id,
          status: "PENDING",
        },
      });

      if (existingUserPengajuan) {
        req.flash(
          "error",
          "Anda sudah memiliki pengajuan yang sedang diproses",
        );
        return res.redirect("/pengajuan/status");
      }

      // Hitung umur dari tanggal lahir
      const birthDate = new Date(tanggalLahir);
      const today = new Date();
      let calculatedAge = today.getFullYear() - birthDate.getFullYear();
      const monthDiff = today.getMonth() - birthDate.getMonth();

      if (
        monthDiff < 0 ||
        (monthDiff === 0 && today.getDate() < birthDate.getDate())
      ) {
        calculatedAge--;
      }

      // Buat pengajuan baru
      const pengajuan = await prisma.pengajuanPenduduk.create({
        data: {
          nik,
          nama,
          alamat,
          umur: calculatedAge,
          agama,
          tanggalLahir: new Date(tanggalLahir),
          jenisKelamin,
          pekerjaan,
          statusPerkawinan,
          tempatLahir,
          noTelepon: noTelepon || null,
          namaAyah: namaAyah || null,
          namaIbu: namaIbu || null,
          foto: req.file.filename, // Simpan nama file foto
          userId: req.user.id,
          status: "PENDING",
        },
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
    const pengajuan = await prisma.pengajuanPenduduk.findFirst({
      where: { userId: req.user.id },
      include: {
        approvedBy: {
          select: {
            nama: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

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
    // Cari pengajuan user yang ditolak
    const pengajuan = await prisma.pengajuanPenduduk.findFirst({
      where: {
        userId: req.user.id,
        status: "DITOLAK",
      },
    });

    if (!pengajuan) {
      req.flash("error", "Tidak ada pengajuan yang dapat dihapus");
      return res.redirect("/pengajuan/status");
    }

    // Hapus pengajuan
    await prisma.pengajuanPenduduk.delete({
      where: { id: pengajuan.id },
    });

    req.flash(
      "success",
      "Pengajuan berhasil dihapus. Anda dapat mengajukan kembali dengan data yang sudah diperbaiki.",
    );
    res.redirect("/dashboard");
  } catch (error) {
    console.error("Error deleting pengajuan:", error);
    req.flash("error", "Terjadi kesalahan saat menghapus pengajuan");
    res.redirect("/pengajuan/status");
  }
});

module.exports = router;
