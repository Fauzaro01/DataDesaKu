const express = require("express");
const router = express.Router();
const prisma = require("../lib/prisma");
const { ensureAuthenticated, ensureAdmin } = require("../config/passport");
const { logActivity } = require("../lib/activityLog");

// Admin pengajuan dashboard - Lihat semua pengajuan dengan pagination & search
router.get("/pengajuan", ensureAuthenticated, ensureAdmin, async (req, res) => {
  try {
    const { search, status, page = 1 } = req.query;
    const limit = 10;
    const offset = (parseInt(page) - 1) * limit;

    // Build where clause
    const where = {};
    if (status && ["PENDING", "DISETUJUI", "DITOLAK"].includes(status)) {
      where.status = status;
    }
    if (search) {
      where.OR = [
        { nama: { contains: search } },
        { nik: { contains: search } },
        { user: { email: { contains: search } } },
      ];
    }

    // Query dengan pagination
    const [pengajuan, total] = await Promise.all([
      prisma.pengajuanPenduduk.findMany({
        where,
        include: {
          user: {
            select: { id: true, nama: true, email: true },
          },
          approvedBy: {
            select: { id: true, nama: true, email: true },
          },
        },
        orderBy: [
          { status: "asc" }, // PENDING dulu
          { createdAt: "desc" },
        ],
        skip: offset,
        take: limit,
      }),
      prisma.pengajuanPenduduk.count({ where }),
    ]);

    // Hitung statistik total (bukan hanya yang tampil)
    const [statPending, statDisetujui, statDitolak] = await Promise.all([
      prisma.pengajuanPenduduk.count({ where: { status: "PENDING" } }),
      prisma.pengajuanPenduduk.count({ where: { status: "DISETUJUI" } }),
      prisma.pengajuanPenduduk.count({ where: { status: "DITOLAK" } }),
    ]);

    const totalPages = Math.ceil(total / limit);

    res.render("admin/pengajuan", {
      title: "Review Pengajuan - Admin DataDesaKu",
      user: req.user,
      pengajuan,
      stats: {
        pending: statPending,
        disetujui: statDisetujui,
        ditolak: statDitolak,
      },
      search: search || "",
      filterStatus: status || "",
      currentPage: parseInt(page),
      totalPages,
      total,
      messages: req.flash(),
    });
  } catch (error) {
    console.error("Error fetching pengajuan:", error);
    req.flash("error", "Terjadi kesalahan saat memuat data pengajuan");
    res.redirect("/admin");
  }
});

// Approve pengajuan
router.post(
  "/pengajuan/:id/approve",
  ensureAuthenticated,
  ensureAdmin,
  async (req, res) => {
    try {
      const { id } = req.params;

      // Cek apakah pengajuan ada dan masih pending
      const pengajuan = await prisma.pengajuanPenduduk.findUnique({
        where: { id: parseInt(id) },
        include: {
          user: true,
        },
      });

      if (!pengajuan) {
        req.flash("error", "Pengajuan tidak ditemukan");
        return res.redirect("/admin/pengajuan");
      }

      if (pengajuan.status !== "PENDING") {
        req.flash("error", "Pengajuan sudah diproses sebelumnya");
        return res.redirect("/admin/pengajuan");
      }

      // Cek apakah NIK sudah terdaftar di tabel Penduduk
      const existingPenduduk = await prisma.penduduk.findUnique({
        where: { nik: pengajuan.nik },
      });

      if (existingPenduduk) {
        req.flash("error", "NIK sudah terdaftar sebagai penduduk");
        return res.redirect("/admin/pengajuan");
      }

      // Gunakan transaction untuk approve dan create penduduk
      const result = await prisma.$transaction(async (tx) => {
        // 1. Update status pengajuan
        const updatedPengajuan = await tx.pengajuanPenduduk.update({
          where: { id: parseInt(id) },
          data: {
            status: "DISETUJUI",
            approvedAt: new Date(),
            approvedById: req.user.id,
          },
        });

        // 2. Buat data penduduk baru dari pengajuan
        const newPenduduk = await tx.penduduk.create({
          data: {
            nik: pengajuan.nik,
            nama: pengajuan.nama,
            tempatLahir: pengajuan.tempatLahir,
            tanggalLahir: pengajuan.tanggalLahir,
            jenisKelamin: pengajuan.jenisKelamin,
            agama: pengajuan.agama,
            statusPerkawinan: pengajuan.statusPerkawinan,
            pekerjaan: pengajuan.pekerjaan,
            alamat: pengajuan.alamat,
            noTelepon: pengajuan.noTelepon,
            namaAyah: pengajuan.namaAyah,
            namaIbu: pengajuan.namaIbu,
            foto: pengajuan.foto, // Transfer foto dari pengajuan
            userId: pengajuan.userId, // Menghubungkan dengan user yang mengajukan
          },
        });

        return { updatedPengajuan, newPenduduk };
      });

      // Catat aktivitas approve
      await logActivity({
        userId: req.user.id,
        action: "APPROVE",
        tableName: "pengajuan_penduduk",
        recordId: id,
        newValues: {
          status: "DISETUJUI",
          nama: pengajuan.nama,
          nik: pengajuan.nik,
        },
        req,
      });

      req.flash(
        "success",
        `Pengajuan atas nama ${pengajuan.nama} berhasil disetujui dan data penduduk telah dibuat`,
      );
      res.redirect("/admin/pengajuan");
    } catch (error) {
      console.error("Error approving pengajuan:", error);

      if (error.code === "P2002") {
        req.flash("error", "NIK sudah terdaftar sebagai penduduk");
      } else {
        req.flash("error", "Terjadi kesalahan saat menyetujui pengajuan");
      }

      res.redirect("/admin/pengajuan");
    }
  },
);

// Reject pengajuan
router.post(
  "/pengajuan/:id/reject",
  ensureAuthenticated,
  ensureAdmin,
  async (req, res) => {
    try {
      const { id } = req.params;
      const { catatan } = req.body;

      // Cek apakah pengajuan ada dan masih pending
      const pengajuan = await prisma.pengajuanPenduduk.findUnique({
        where: { id: parseInt(id) },
      });

      if (!pengajuan) {
        req.flash("error", "Pengajuan tidak ditemukan");
        return res.redirect("/admin/pengajuan");
      }

      if (pengajuan.status !== "PENDING") {
        req.flash("error", "Pengajuan sudah diproses sebelumnya");
        return res.redirect("/admin/pengajuan");
      }

      // Update status pengajuan menjadi ditolak
      await prisma.pengajuanPenduduk.update({
        where: { id: parseInt(id) },
        data: {
          status: "DITOLAK",
          approvedAt: new Date(),
          approvedById: req.user.id,
          catatanAdmin: catatan || null,
        },
      });

      req.flash(
        "success",
        `Pengajuan atas nama ${pengajuan.nama} telah ditolak`,
      );

      // Catat aktivitas reject
      await logActivity({
        userId: req.user.id,
        action: "REJECT",
        tableName: "pengajuan_penduduk",
        recordId: id,
        newValues: {
          status: "DITOLAK",
          nama: pengajuan.nama,
          catatan: catatan || null,
        },
        req,
      });

      res.redirect("/admin/pengajuan");
    } catch (error) {
      console.error("Error rejecting pengajuan:", error);
      req.flash("error", "Terjadi kesalahan saat menolak pengajuan");
      res.redirect("/admin/pengajuan");
    }
  },
);

// Admin kartu dashboard - Kelola kartu penduduk
router.get("/kartu", ensureAuthenticated, ensureAdmin, async (req, res) => {
  try {
    // Ambil semua penduduk beserta status kartunya
    const pendudukWithCard = await prisma.penduduk.findMany({
      where: { uidKartu: { not: null } },
      select: {
        id: true,
        nama: true,
        nik: true,
        uidKartu: true,
        foto: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { updatedAt: "desc" },
    });

    const pendudukWithoutCard = await prisma.penduduk.findMany({
      where: { uidKartu: null },
      select: {
        id: true,
        nama: true,
        nik: true,
        foto: true,
        createdAt: true,
      },
      orderBy: { nama: "asc" },
    });

    // Statistik
    const totalPenduduk = await prisma.penduduk.count();
    const stats = {
      total: totalPenduduk,
      withCard: pendudukWithCard.length,
      withoutCard: pendudukWithoutCard.length,
      percentage:
        totalPenduduk > 0
          ? Math.round((pendudukWithCard.length / totalPenduduk) * 100)
          : 0,
    };

    res.render("admin/kartu/index", {
      title: "Manajemen Kartu Penduduk - Admin DataDesaKu",
      user: req.user,
      pendudukWithCard,
      pendudukWithoutCard,
      stats,
      messages: req.flash(),
    });
  } catch (error) {
    console.error("Error fetching kartu data:", error);
    req.flash("error", "Terjadi kesalahan saat memuat data kartu");
    res.redirect("/admin");
  }
});

// Form pendaftaran kartu manual
router.get(
  "/kartu/daftar/:pendudukId",
  ensureAuthenticated,
  ensureAdmin,
  async (req, res) => {
    try {
      const { pendudukId } = req.params;

      const penduduk = await prisma.penduduk.findUnique({
        where: { id: parseInt(pendudukId) },
      });

      if (!penduduk) {
        req.flash("error", "Penduduk tidak ditemukan");
        return res.redirect("/admin/kartu");
      }

      if (penduduk.uidKartu) {
        req.flash("error", "Penduduk sudah memiliki kartu");
        return res.redirect("/admin/kartu");
      }

      res.render("admin/kartu/daftar", {
        title: `Daftarkan Kartu - ${penduduk.nama}`,
        user: req.user,
        penduduk,
        messages: req.flash(),
      });
    } catch (error) {
      console.error("Error loading daftar kartu form:", error);
      req.flash("error", "Terjadi kesalahan saat memuat formulir");
      res.redirect("/admin/kartu");
    }
  },
);

// Process pendaftaran kartu manual
router.post(
  "/kartu/daftar/:pendudukId",
  ensureAuthenticated,
  ensureAdmin,
  async (req, res) => {
    try {
      const { pendudukId } = req.params;
      const { uidKartu } = req.body;

      // Validasi input
      if (!uidKartu || uidKartu.trim() === "") {
        req.flash("error", "UID Kartu harus diisi");
        return res.redirect(`/admin/kartu/daftar/${pendudukId}`);
      }

      // Validasi format UID
      if (!/^[A-Fa-f0-9]{8,16}$/i.test(uidKartu.trim())) {
        req.flash(
          "error",
          "Format UID Kartu tidak valid (gunakan 8-16 karakter hex)",
        );
        return res.redirect(`/admin/kartu/daftar/${pendudukId}`);
      }

      // Cek apakah UID sudah digunakan
      const existingCard = await prisma.penduduk.findFirst({
        where: { uidKartu: uidKartu.trim().toUpperCase() },
      });

      if (existingCard) {
        req.flash(
          "error",
          `UID Kartu sudah digunakan oleh ${existingCard.nama}`,
        );
        return res.redirect(`/admin/kartu/daftar/${pendudukId}`);
      }

      // Cek penduduk
      const penduduk = await prisma.penduduk.findUnique({
        where: { id: parseInt(pendudukId) },
      });

      if (!penduduk) {
        req.flash("error", "Penduduk tidak ditemukan");
        return res.redirect("/admin/kartu");
      }

      if (penduduk.uidKartu) {
        req.flash("error", "Penduduk sudah memiliki kartu");
        return res.redirect("/admin/kartu");
      }

      // Assign kartu
      await prisma.penduduk.update({
        where: { id: parseInt(pendudukId) },
        data: { uidKartu: uidKartu.trim().toUpperCase() },
      });

      req.flash("success", `Kartu berhasil didaftarkan untuk ${penduduk.nama}`);
      res.redirect("/admin/kartu");
    } catch (error) {
      console.error("Error assigning card:", error);
      req.flash("error", "Terjadi kesalahan saat mendaftarkan kartu");
      res.redirect("/admin/kartu");
    }
  },
);

// Hapus kartu dari penduduk
router.post(
  "/kartu/hapus/:pendudukId",
  ensureAuthenticated,
  ensureAdmin,
  async (req, res) => {
    try {
      const { pendudukId } = req.params;

      const penduduk = await prisma.penduduk.findUnique({
        where: { id: parseInt(pendudukId) },
      });

      if (!penduduk) {
        req.flash("error", "Penduduk tidak ditemukan");
        return res.redirect("/admin/kartu");
      }

      if (!penduduk.uidKartu) {
        req.flash("error", "Penduduk tidak memiliki kartu");
        return res.redirect("/admin/kartu");
      }

      await prisma.penduduk.update({
        where: { id: parseInt(pendudukId) },
        data: { uidKartu: null },
      });

      req.flash("success", `Kartu berhasil dihapus dari ${penduduk.nama}`);
      res.redirect("/admin/kartu");
    } catch (error) {
      console.error("Error removing card:", error);
      req.flash("error", "Terjadi kesalahan saat menghapus kartu");
      res.redirect("/admin/kartu");
    }
  },
);

// Halaman scan kartu
router.get("/scan", ensureAuthenticated, ensureAdmin, async (req, res) => {
  try {
    res.render("admin/scan", {
      title: "Scan Kartu Penduduk - Admin DataDesaKu",
      user: req.user,
      messages: req.flash(),
    });
  } catch (error) {
    console.error("Error loading scan page:", error);
    req.flash("error", "Terjadi kesalahan saat memuat halaman scan");
    res.redirect("/admin/kartu");
  }
});

// Halaman pending kartu
router.get(
  "/kartu/pending",
  ensureAuthenticated,
  ensureAdmin,
  async (req, res) => {
    try {
      // Ambil penduduk yang belum berkartu
      const pendudukWithoutCard = await prisma.penduduk.findMany({
        where: { uidKartu: null },
        select: {
          id: true,
          nama: true,
          nik: true,
          foto: true,
          createdAt: true,
        },
        orderBy: { nama: "asc" },
      });

      res.render("admin/kartu/pending", {
        title: "Kartu Pending - Admin DataDesaKu",
        user: req.user,
        pendudukWithoutCard,
        messages: req.flash(),
      });
    } catch (error) {
      console.error("Error loading pending page:", error);
      req.flash("error", "Terjadi kesalahan saat memuat halaman pending");
      res.redirect("/admin/kartu");
    }
  },
);

module.exports = router;
