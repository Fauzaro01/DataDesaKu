const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const prisma = require("../lib/prisma");
const { ensureAuthenticated, ensureAdmin } = require("../config/passport");
const { logActivity } = require("../lib/activityLog");
const { pendudukValidation, handleValidationErrors } = require("../middleware/validators");
const { NotFoundError, ValidationError } = require("../lib/errors");
const { isPrismaError, handlePrismaError } = require("../middleware/prismaErrorHandler");
const pendudukService = require("../lib/services/pendudukService");

// Allowed extensions
const allowedExts = [".jpg", ".jpeg", ".png", ".webp"];
const allowedMimes = ["image/jpeg", "image/png", "image/webp"];

// Konfigurasi multer untuk upload foto penduduk
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "public/img/upload/"),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!allowedExts.includes(ext)) {
      return cb(new Error("Ekstensi file tidak diizinkan. Gunakan JPG, JPEG, PNG, atau WEBP"), false);
    }
    if (file.originalname.length > 255) {
      return cb(new Error("Nama file terlalu panjang (maks 255 karakter)"), false);
    }
    cb(null, `penduduk_${crypto.randomUUID()}${ext}`);
  },
});
const uploadFoto = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!allowedMimes.includes(file.mimetype) || !allowedExts.includes(ext)) {
      cb(new Error("File harus berupa gambar (JPG, JPEG, PNG, atau WEBP)"), false);
    } else {
      cb(null, true);
    }
  },
  limits: { fileSize: 2 * 1024 * 1024 }, // 2MB
});

// Halaman daftar penduduk
router.get("/", ensureAuthenticated, ensureAdmin, async (req, res) => {
  try {
    const { search, page = 1, sort } = req.query;
    const limit = 10;

    // Build sort order
    let orderBy = { createdAt: "desc" };
    if (sort === "nama_asc") orderBy = { nama: "asc" };
    else if (sort === "nama_desc") orderBy = { nama: "desc" };
    else if (sort === "newest") orderBy = { createdAt: "desc" };
    else if (sort === "oldest") orderBy = { createdAt: "asc" };

    const { penduduk, total, totalPages } = await pendudukService.getAllPenduduk({
      search,
      page: parseInt(page),
      limit,
      orderBy,
    });

    res.render("admin/penduduk/index", {
      title: "Data Penduduk - Admin DataDesaKu",
      user: req.user,
      penduduk,
      search: search || "",
      sort: sort || "",
      currentPage: parseInt(page),
      totalPages,
      total,
      messages: req.flash(),
    });
  } catch (error) {
    console.error("Error fetching penduduk:", error);
    req.flash("error", "Terjadi kesalahan saat memuat data penduduk");
    res.redirect("/admin");
  }
});

// Halaman tambah penduduk
router.get("/tambah", ensureAuthenticated, ensureAdmin, (req, res) => {
  res.render("admin/penduduk/tambah", {
    title: "Tambah Penduduk - Admin DataDesaKu",
    user: req.user,
    messages: req.flash(),
  });
});

// Halaman trash (penduduk terhapus)
router.get("/trash", ensureAuthenticated, ensureAdmin, async (req, res) => {
  try {
    const { page = 1 } = req.query;
    const limit = 10;

    const { penduduk, total, totalPages } = await pendudukService.getDeletedPenduduk({
      page: parseInt(page),
      limit,
    });

    res.render("admin/penduduk/trash", {
      title: "Penduduk Terhapus - Admin DataDesaKu",
      user: req.user,
      penduduk,
      currentPage: parseInt(page),
      totalPages,
      total,
      messages: req.flash(),
    });
  } catch (error) {
    console.error("Error fetching deleted penduduk:", error);
    req.flash("error", "Terjadi kesalahan saat memuat data terhapus");
    res.redirect("/admin/penduduk");
  }
});

// Restore penduduk
router.post("/:id/restore", ensureAuthenticated, ensureAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const restored = await pendudukService.restorePenduduk(id);

    await logActivity({
      userId: req.user.id,
      action: "UPDATE",
      tableName: "penduduk",
      recordId: id,
      newValues: { nama: restored.nama, action: "restore" },
      req,
    });

    req.flash("success", `Data penduduk ${restored.nama} berhasil dipulihkan`);
    res.redirect("/admin/penduduk/trash");
  } catch (error) {
    console.error("Error restoring penduduk:", error);
    if (error.isOperational) {
      req.flash("error", error.message);
    } else {
      req.flash("error", "Terjadi kesalahan saat memulihkan data");
    }
    res.redirect("/admin/penduduk/trash");
  }
});

// Permanent delete
router.post("/:id/permanent-delete", ensureAuthenticated, ensureAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await pendudukService.permanentDeletePenduduk(id);

    await logActivity({
      userId: req.user.id,
      action: "DELETE",
      tableName: "penduduk",
      recordId: id,
      oldValues: { nik: deleted.nik, nama: deleted.nama, action: "permanent_delete" },
      req,
    });

    req.flash("success", `Data penduduk ${deleted.nama} berhasil dihapus permanen`);
    res.redirect("/admin/penduduk/trash");
  } catch (error) {
    console.error("Error permanently deleting penduduk:", error);
    if (error.isOperational) {
      req.flash("error", error.message);
    } else {
      req.flash("error", "Terjadi kesalahan saat menghapus data permanen");
    }
    res.redirect("/admin/penduduk/trash");
  }
});

// Proses tambah penduduk
router.post("/tambah", ensureAuthenticated, ensureAdmin, pendudukValidation, handleValidationErrors("/admin/penduduk/tambah"), async (req, res) => {
  try {
    const {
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
      uidKartu,
    } = req.body;

    const newPenduduk = await pendudukService.createPenduduk({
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
      uidKartu,
    });

    await logActivity({
      userId: req.user.id,
      action: "CREATE",
      tableName: "penduduk",
      recordId: newPenduduk.id,
      newValues: { nik, nama, pekerjaan, agama },
      req,
    });

    req.flash("success", `Data penduduk ${nama} berhasil ditambahkan`);
    res.redirect("/admin/penduduk");
  } catch (error) {
    console.error("Error creating penduduk:", error);
    if (error.isOperational) {
      req.flash("error", error.message);
    } else if (isPrismaError(error)) {
      const appError = handlePrismaError(error);
      req.flash("error", appError.message);
    } else {
      req.flash("error", "Terjadi kesalahan saat menambahkan data");
    }
    res.redirect("/admin/penduduk/tambah");
  }
});

// Halaman edit penduduk
router.get("/:id/edit", ensureAuthenticated, ensureAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    const penduduk = await pendudukService.getPendudukById(id);

    res.render("admin/penduduk/edit", {
      title: "Edit Penduduk - Admin DataDesaKu",
      user: req.user,
      penduduk,
      messages: req.flash(),
    });
  } catch (error) {
    console.error("Error loading edit form:", error);
    if (error.isOperational) {
      req.flash("error", error.message);
    } else {
      req.flash("error", "Terjadi kesalahan saat memuat data");
    }
    res.redirect("/admin/penduduk");
  }
});

// Proses edit penduduk (dengan upload foto opsional)
router.post(
  "/:id/edit",
  ensureAuthenticated,
  ensureAdmin,
  pendudukValidation,
  handleValidationErrors(),
  uploadFoto.single("foto"),
  async (req, res) => {
    try {
      const { id } = req.params;
      const {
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
        uidKartu,
      } = req.body;

      // Get existing penduduk for foto handling (exclude soft-deleted)
      const existingPenduduk = await prisma.penduduk.findFirst({
        where: { id: parseInt(id), deletedAt: null },
      });

      if (!existingPenduduk) {
        req.flash("error", "Data penduduk tidak ditemukan");
        return res.redirect("/admin/penduduk");
      }

      // Handle foto update
      let newFoto = existingPenduduk.foto;
      if (req.file) {
        // Hapus foto lama jika ada
        if (existingPenduduk.foto) {
          const oldFotoPath = path.join(
            __dirname,
            "../public/img/upload",
            existingPenduduk.foto,
          );
          if (fs.existsSync(oldFotoPath)) {
            fs.unlinkSync(oldFotoPath);
          }
        }
        newFoto = req.file.filename;
      }

      const { updatedPenduduk, existingPenduduk: oldPenduduk } = await pendudukService.updatePenduduk(id, {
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
        uidKartu,
        foto: newFoto,
      });

      await logActivity({
        userId: req.user.id,
        action: "UPDATE",
        tableName: "penduduk",
        recordId: id,
        oldValues: { nik: oldPenduduk.nik, nama: oldPenduduk.nama },
        newValues: { nik, nama },
        req,
      });

      req.flash("success", `Data penduduk ${nama} berhasil diperbarui`);
      res.redirect("/admin/penduduk");
    } catch (error) {
      console.error("Error updating penduduk:", error);
      if (error.isOperational) {
        req.flash("error", error.message);
      } else if (isPrismaError(error)) {
        const appError = handlePrismaError(error);
        req.flash("error", appError.message);
      } else {
        req.flash("error", "Terjadi kesalahan saat memperbarui data");
      }
      res.redirect(`/admin/penduduk/${req.params.id}/edit`);
    }
  },
);

// Hapus penduduk
router.post(
  "/:id/delete",
  ensureAuthenticated,
  ensureAdmin,
  async (req, res) => {
    try {
      const { id } = req.params;

      const penduduk = await pendudukService.deletePenduduk(id);

      await logActivity({
        userId: req.user.id,
        action: "DELETE",
        tableName: "penduduk",
        recordId: id,
        oldValues: { nik: penduduk.nik, nama: penduduk.nama },
        req,
      });

      req.flash("success", `Data penduduk ${penduduk.nama} berhasil dipindahkan ke sampah`);
      res.redirect("/admin/penduduk");
    } catch (error) {
      console.error("Error deleting penduduk:", error);
      if (error.isOperational) {
        req.flash("error", error.message);
      } else {
        req.flash("error", "Terjadi kesalahan saat menghapus data");
      }
      res.redirect("/admin/penduduk");
    }
  },
);

// Lihat detail penduduk
router.get("/:id", ensureAuthenticated, ensureAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    const penduduk = await pendudukService.getPendudukById(id, { includeUser: true });

    res.render("admin/penduduk/detail", {
      title: `Detail ${penduduk.nama} - Admin DataDesaKu`,
      user: req.user,
      penduduk,
      messages: req.flash(),
    });
  } catch (error) {
    console.error("Error loading penduduk detail:", error);
    if (error.isOperational) {
      req.flash("error", error.message);
    } else {
      req.flash("error", "Terjadi kesalahan saat memuat data");
    }
    res.redirect("/admin/penduduk");
  }
});

module.exports = router;
