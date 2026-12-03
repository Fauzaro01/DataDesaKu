const express = require('express');
const router = express.Router();
const prisma = require('../lib/prisma');
const { ensureAuthenticated, ensureAdmin } = require('../config/passport');
const { logActivity } = require('../lib/activityLog');
const { infoDesaValidation, handleValidationErrors } = require('../middleware/validators');
const { isPrismaError, handlePrismaError } = require('../middleware/prismaErrorHandler');
const infoDesaService = require('../lib/services/infoDesaService');
const { userLimiter } = require('../middleware/rateLimiter');

// GET /admin/info-desa - Halaman kelola info desa
router.get('/', ensureAuthenticated, ensureAdmin, userLimiter, async (req, res) => {
  try {
    const infoDesa = await infoDesaService.getInfoDesa();

    res.render('admin/info-desa', {
      title: 'Info Desa - Admin DataDesaKu',
      user: req.user,
      infoDesa,
      messages: req.flash(),
    });
  } catch (error) {
    console.error('Error loading info desa:', error);
    req.flash('error', 'Terjadi kesalahan saat memuat info desa');
    res.redirect('/admin');
  }
});

// POST /admin/info-desa - Simpan / Update info desa
router.post('/', ensureAuthenticated, ensureAdmin, userLimiter, infoDesaValidation, handleValidationErrors('/admin/info-desa'), async (req, res) => {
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

    const { infoDesa, action, recordId } = await infoDesaService.upsertInfoDesa({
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
    });

    await logActivity({
      userId: req.user.id,
      action,
      tableName: 'info_desa',
      recordId,
      newValues: { namaDesa, kepalaDesa },
      req,
    });

    req.flash('success', action === 'CREATE' ? 'Info desa berhasil disimpan' : 'Info desa berhasil diperbarui');
    res.redirect('/admin/info-desa');
  } catch (error) {
    console.error('Error saving info desa:', error);
    if (isPrismaError(error)) {
      const appError = handlePrismaError(error);
      req.flash('error', appError.message);
    } else if (error.isOperational) {
      req.flash('error', error.message);
    } else {
      req.flash('error', 'Terjadi kesalahan saat menyimpan info desa');
    }
    res.redirect('/admin/info-desa');
  }
});

module.exports = router;
