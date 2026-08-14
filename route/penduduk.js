const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const prisma = require("../lib/prisma");
const { ensureAuthenticated, ensureAdmin } = require("../config/passport");
const { logActivity } = require("../lib/activityLog");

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
    const { search, page = 1 } = req.query;
    const limit = 10;
    const offset = (page - 1) * limit;

    // Build query conditions
    const where = search
      ? {
          OR: [
            { nama: { contains: search } },
            { nik: { contains: search } },
            { alamat: { contains: search } },
          ],
        }
      : {};

    // Get penduduk dengan pagination
    const [penduduk, total] = await Promise.all([
      prisma.penduduk.findMany({
        where,
        include: {
          user: {
            select: {
              nama: true,
              email: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
        skip: offset,
        take: limit,
      }),
      prisma.penduduk.count({ where }),
    ]);

    const totalPages = Math.ceil(total / limit);

    res.render("admin/penduduk/index", {
      title: "Data Penduduk - Admin DataDesaKu",
      user: req.user,
      penduduk,
      search: search || "",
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

// Proses tambah penduduk
router.post("/tambah", ensureAuthenticated, ensureAdmin, async (req, res) => {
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

    // Validasi input wajib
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
      return res.redirect("/admin/penduduk/tambah");
    }

    // Validasi NIK
    if (!/^\d{16}$/.test(nik)) {
      req.flash("error", "NIK harus 16 digit angka");
      return res.redirect("/admin/penduduk/tambah");
    }

    // Cek duplikasi NIK
    const existingNIK = await prisma.penduduk.findUnique({
      where: { nik },
    });

    if (existingNIK) {
      req.flash("error", "NIK sudah terdaftar");
      return res.redirect("/admin/penduduk/tambah");
    }

    // Cek duplikasi UID Kartu jika diisi
    if (uidKartu) {
      const existingUID = await prisma.penduduk.findUnique({
        where: { uidKartu },
      });

      if (existingUID) {
        req.flash("error", "UID Kartu sudah digunakan");
        return res.redirect("/admin/penduduk/tambah");
      }
    }

    // Buat data penduduk baru
    const newPenduduk = await prisma.penduduk.create({
      data: {
        nik,
        nama,
        alamat,
        agama,
        tanggalLahir: new Date(tanggalLahir),
        jenisKelamin,
        pekerjaan,
        statusPerkawinan,
        tempatLahir,
        noTelepon: noTelepon || null,
        namaAyah: namaAyah || null,
        namaIbu: namaIbu || null,
        uidKartu: uidKartu || null,
      },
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
    if (error.code === "P2002") {
      req.flash("error", "Data sudah ada (NIK atau UID Kartu duplikat)");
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

    const penduduk = await prisma.penduduk.findUnique({
      where: { id: parseInt(id) },
    });

    if (!penduduk) {
      req.flash("error", "Data penduduk tidak ditemukan");
      return res.redirect("/admin/penduduk");
    }

    res.render("admin/penduduk/edit", {
      title: "Edit Penduduk - Admin DataDesaKu",
      user: req.user,
      penduduk,
      messages: req.flash(),
    });
  } catch (error) {
    console.error("Error loading edit form:", error);
    req.flash("error", "Terjadi kesalahan saat memuat data");
    res.redirect("/admin/penduduk");
  }
});

// Proses edit penduduk (dengan upload foto opsional)
router.post(
  "/:id/edit",
  ensureAuthenticated,
  ensureAdmin,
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

      // Cek apakah penduduk ada
      const existingPenduduk = await prisma.penduduk.findUnique({
        where: { id: parseInt(id) },
      });

      if (!existingPenduduk) {
        req.flash("error", "Data penduduk tidak ditemukan");
        return res.redirect("/admin/penduduk");
      }

      // Validasi input wajib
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
        return res.redirect(`/admin/penduduk/${id}/edit`);
      }

      // Validasi NIK
      if (!/^\d{16}$/.test(nik)) {
        req.flash("error", "NIK harus 16 digit angka");
        return res.redirect(`/admin/penduduk/${id}/edit`);
      }

      // Cek duplikasi NIK (kecuali NIK sendiri)
      if (nik !== existingPenduduk.nik) {
        const duplicateNIK = await prisma.penduduk.findUnique({
          where: { nik },
        });

        if (duplicateNIK) {
          req.flash("error", "NIK sudah digunakan oleh penduduk lain");
          return res.redirect(`/admin/penduduk/${id}/edit`);
        }
      }

      // Cek duplikasi UID Kartu (kecuali UID sendiri)
      if (uidKartu && uidKartu !== existingPenduduk.uidKartu) {
        const duplicateUID = await prisma.penduduk.findUnique({
          where: { uidKartu },
        });

        if (duplicateUID) {
          req.flash("error", "UID Kartu sudah digunakan oleh penduduk lain");
          return res.redirect(`/admin/penduduk/${id}/edit`);
        }
      }

      // Update data penduduk
      // Siapkan data foto baru jika ada file yang diupload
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

      await prisma.penduduk.update({
        where: { id: parseInt(id) },
        data: {
          nik,
          nama,
          alamat,
          agama,
          tanggalLahir: new Date(tanggalLahir),
          jenisKelamin,
          pekerjaan,
          statusPerkawinan,
          tempatLahir,
          noTelepon: noTelepon || null,
          namaAyah: namaAyah || null,
          namaIbu: namaIbu || null,
          uidKartu: uidKartu || null,
          foto: newFoto,
        },
      });

      await logActivity({
        userId: req.user.id,
        action: "UPDATE",
        tableName: "penduduk",
        recordId: id,
        oldValues: { nik: existingPenduduk.nik, nama: existingPenduduk.nama },
        newValues: { nik, nama },
        req,
      });

      req.flash("success", `Data penduduk ${nama} berhasil diperbarui`);
      res.redirect("/admin/penduduk");
    } catch (error) {
      console.error("Error updating penduduk:", error);
      if (error.code === "P2002") {
        req.flash("error", "Data sudah ada (NIK atau UID Kartu duplikat)");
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

      const penduduk = await prisma.penduduk.findUnique({
        where: { id: parseInt(id) },
      });

      if (!penduduk) {
        req.flash("error", "Data penduduk tidak ditemukan");
        return res.redirect("/admin/penduduk");
      }

      // Hapus data penduduk
      await prisma.penduduk.delete({
        where: { id: parseInt(id) },
      });

      await logActivity({
        userId: req.user.id,
        action: "DELETE",
        tableName: "penduduk",
        recordId: id,
        oldValues: { nik: penduduk.nik, nama: penduduk.nama },
        req,
      });

      req.flash("success", `Data penduduk ${penduduk.nama} berhasil dihapus`);
      res.redirect("/admin/penduduk");
    } catch (error) {
      console.error("Error deleting penduduk:", error);
      req.flash("error", "Terjadi kesalahan saat menghapus data");
      res.redirect("/admin/penduduk");
    }
  },
);

// Lihat detail penduduk
router.get("/:id", ensureAuthenticated, ensureAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    const penduduk = await prisma.penduduk.findUnique({
      where: { id: parseInt(id) },
      include: {
        user: {
          select: {
            nama: true,
            email: true,
            createdAt: true,
          },
        },
      },
    });

    if (!penduduk) {
      req.flash("error", "Data penduduk tidak ditemukan");
      return res.redirect("/admin/penduduk");
    }

    res.render("admin/penduduk/detail", {
      title: `Detail ${penduduk.nama} - Admin DataDesaKu`,
      user: req.user,
      penduduk,
      messages: req.flash(),
    });
  } catch (error) {
    console.error("Error loading penduduk detail:", error);
    req.flash("error", "Terjadi kesalahan saat memuat data");
    res.redirect("/admin/penduduk");
  }
});

module.exports = router;
