const express = require("express");
const router = express.Router();
const prisma = require("../lib/prisma");
const { ensureAuthenticated, ensureAdmin } = require("../config/passport");
const { logActivity } = require("../lib/activityLog");
const { ValidationError } = require("../lib/errors");
const { isPrismaError, handlePrismaError } = require("../middleware/prismaErrorHandler");

// GET /admin/info-desa - Halaman kelola info desa
router.get("/", ensureAuthenticated, ensureAdmin, async (req, res) => {
  try {
    // Ambil info desa (hanya satu record)
    const infoDesa = await prisma.infoDesa.findFirst();

    res.render("admin/info-desa", {
      title: "Info Desa - Admin DataDesaKu",
      user: req.user,
      infoDesa,
      messages: req.flash(),
    });
  } catch (error) {
    console.error("Error loading info desa:", error);
    req.flash("error", "Terjadi kesalahan saat memuat info desa");
    res.redirect("/admin");
  }
});

// POST /admin/info-desa - Simpan / Update info desa
router.post("/", ensureAuthenticated, ensureAdmin, async (req, res) => {
  try {
    const {
      namaDesa,
      kecamatan,
      kabupaten,
      provinsi,
      kodePos,
      kepalaDesa,
      alamatKantor,
      noTelepon,
      email,
      website,
      deskripsi,
      luasWilayah,
      jumlahDusun,
    } = req.body;

    // Validasi field wajib
    if (
      !namaDesa ||
      !kecamatan ||
      !kabupaten ||
      !provinsi ||
      !kepalaDesa ||
      !alamatKantor
    ) {
      throw new ValidationError("Field yang bertanda * wajib diisi");
    }

    const existing = await prisma.infoDesa.findFirst();

    if (existing) {
      // Update jika sudah ada
      await prisma.infoDesa.update({
        where: { id: existing.id },
        data: {
          namaDesa,
          kecamatan,
          kabupaten,
          provinsi,
          kodePos: kodePos || null,
          kepalaDesa,
          alamatKantor,
          noTelepon: noTelepon || null,
          email: email || null,
          website: website || null,
          deskripsi: deskripsi || null,
          luasWilayah: luasWilayah || null,
          jumlahDusun: jumlahDusun ? parseInt(jumlahDusun) : null,
        },
      });

      await logActivity({
        userId: req.user.id,
        action: "UPDATE",
        tableName: "info_desa",
        recordId: existing.id,
        newValues: { namaDesa, kepalaDesa },
        req,
      });

      req.flash("success", "Info desa berhasil diperbarui");
    } else {
      // Buat baru jika belum ada
      const newInfo = await prisma.infoDesa.create({
        data: {
          namaDesa,
          kecamatan,
          kabupaten,
          provinsi,
          kodePos: kodePos || null,
          kepalaDesa,
          alamatKantor,
          noTelepon: noTelepon || null,
          email: email || null,
          website: website || null,
          deskripsi: deskripsi || null,
          luasWilayah: luasWilayah || null,
          jumlahDusun: jumlahDusun ? parseInt(jumlahDusun) : null,
        },
      });

      await logActivity({
        userId: req.user.id,
        action: "CREATE",
        tableName: "info_desa",
        recordId: newInfo.id,
        newValues: { namaDesa, kepalaDesa },
        req,
      });

      req.flash("success", "Info desa berhasil disimpan");
    }

    res.redirect("/admin/info-desa");
  } catch (error) {
    console.error("Error saving info desa:", error);
    if (isPrismaError(error)) {
      const appError = handlePrismaError(error);
      req.flash("error", appError.message);
    } else if (error.isOperational) {
      req.flash("error", error.message);
    } else {
      req.flash("error", "Terjadi kesalahan saat menyimpan info desa");
    }
    res.redirect("/admin/info-desa");
  }
});

module.exports = router;
