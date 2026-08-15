const express = require("express");
const router = express.Router();
const prisma = require("../lib/prisma");
const { ensureAuthenticated, ensureAdmin } = require("../config/passport");
const { logActivity } = require("../lib/activityLog");
const pengajuanService = require("../lib/services/pengajuanService");
const kartuService = require("../lib/services/kartuService");
const pendudukService = require("../lib/services/pendudukService");
const { NotFoundError, ValidationError } = require("../lib/errors");

// Admin pengajuan dashboard - Lihat semua pengajuan dengan pagination & search
router.get("/pengajuan", ensureAuthenticated, ensureAdmin, async (req, res) => {
  try {
    const { search, status, page = 1 } = req.query;
    const limit = 10;

    const { pengajuan, total, totalPages, stats } = await pengajuanService.getAllPengajuan({
      search,
      status,
      page: parseInt(page),
      limit,
    });

    res.render("admin/pengajuan", {
      title: "Review Pengajuan - Admin DataDesaKu",
      user: req.user,
      pengajuan,
      stats,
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

      const { pengajuan } = await pengajuanService.approvePengajuan(id, req.user.id);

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
      } else if (error.isOperational) {
        req.flash("error", error.message);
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

      const pengajuan = await pengajuanService.rejectPengajuan(id, req.user.id, catatan);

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
      if (error.isOperational) {
        req.flash("error", error.message);
      } else {
        req.flash("error", "Terjadi kesalahan saat menolak pengajuan");
      }
      res.redirect("/admin/pengajuan");
    }
  },
);

// Admin kartu dashboard - Kelola kartu penduduk
router.get("/kartu", ensureAuthenticated, ensureAdmin, async (req, res) => {
  try {
    const { pendudukWithCard, pendudukWithoutCard, stats } = await kartuService.getKartuPageData();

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

      const penduduk = await pendudukService.getPendudukById(pendudukId);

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
      if (error.isOperational) {
        req.flash("error", error.message);
      } else {
        req.flash("error", "Terjadi kesalahan saat memuat formulir");
      }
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

      const updatedPenduduk = await kartuService.assignKartuManual(pendudukId, uidKartu);

      req.flash("success", `Kartu berhasil didaftarkan untuk ${updatedPenduduk.nama}`);
      res.redirect("/admin/kartu");
    } catch (error) {
      console.error("Error assigning card:", error);
      if (error.isOperational) {
        req.flash("error", error.message);
      } else {
        req.flash("error", "Terjadi kesalahan saat mendaftarkan kartu");
      }
      res.redirect(`/admin/kartu/daftar/${req.params.pendudukId}`);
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

      const { penduduk, removedUid } = await kartuService.unassignKartu(pendudukId);

      req.flash("success", `Kartu berhasil dihapus dari ${penduduk.nama}`);
      res.redirect("/admin/kartu");
    } catch (error) {
      console.error("Error removing card:", error);
      if (error.isOperational) {
        req.flash("error", error.message);
      } else {
        req.flash("error", "Terjadi kesalahan saat menghapus kartu");
      }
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
      // Ambil penduduk yang belum berkartu (exclude soft-deleted)
      const pendudukWithoutCard = await prisma.penduduk.findMany({
        where: { uidKartu: null, deletedAt: null },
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
