const express = require('express');
const NodeCache = require('node-cache');
const prisma = require('../lib/prisma');
const { apiKeyAuth } = require('../middleware/apiKeyAuth');
const { ensureAuthenticated, ensureAdmin } = require('../config/passport');
const { apiLimiter, iotScanLimiter } = require('../middleware/rateLimiter');
const { ValidationError, NotFoundError } = require('../lib/errors');
const { scanKartuValidation, assignKartuValidation } = require('../middleware/validators');
const kartuService = require('../lib/services/kartuService');
const router = express.Router();
const cache = new NodeCache({ stdTTL: 300 });

// API validation error handler (returns JSON instead of flash+redirect)
const handleApiValidationErrors = (req, res, next) => {
  const { validationResult } = require('express-validator');
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: errors.array().map(e => e.msg).join(', '),
      code: 'VALIDATION_ERROR',
      errors: errors.array(),
    });
  }
  next();
};

// Terapkan rate limiter umum ke seluruh API
router.use(apiLimiter);

// GET /api/kartu - Mendapatkan semua data kartu
router.get('/kartu', ensureAuthenticated, ensureAdmin, async (req, res, next) => {
  try {
    // Check cache first
    const cacheKey = 'all_kartu_data';
    const cachedData = cache.get(cacheKey);

    if (cachedData) {
      return res.json({
        success: true,
        data: cachedData,
        source: 'cache',
      });
    }

    const result = await kartuService.getAllKartuData();

    // Cache the result
    cache.set(cacheKey, result);

    res.json({
      success: true,
      data: result,
      source: 'database',
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/kartu/scan - Endpoint untuk scan kartu dari IoT device
// Dilindungi API Key agar hanya device terdaftar yang bisa mengakses
router.post('/kartu/scan', iotScanLimiter, apiKeyAuth, scanKartuValidation, handleApiValidationErrors, async (req, res, next) => {
  try {
    const { uid_kartu, device_id, timestamp } = req.body;

    const io = req.app.get('io');

    const { status, penduduk } = await kartuService.processScan(
      uid_kartu,
      device_id,
      io,
      cache,
      timestamp,
    );

    if (status === 'registered') {
      return res.json({
        success: true,
        message: 'Kartu sudah terdaftar',
        data: {
          uid_kartu,
          status: 'registered',
          penduduk: {
            id: penduduk.id,
            nama: penduduk.nama,
            nik: penduduk.nik,
          },
        },
        code: 'ALREADY_REGISTERED',
      });
    }

    // Pending
    res.json({
      success: true,
      message: 'Kartu baru terdeteksi, menunggu pendaftaran',
      data: {
        uid_kartu,
        status: 'pending',
        expires_at: new Date(Date.now() + 1800000).toISOString(), // 30 minutes
      },
      code: 'PENDING_REGISTRATION',
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/kartu/pending - Mendapatkan kartu yang belum didaftarkan
router.get('/kartu/pending', ensureAuthenticated, ensureAdmin, async (req, res, next) => {
  try {
    const pendingCards = await kartuService.getPendingCards(cache);

    res.json({
      success: true,
      data: pendingCards,
      count: pendingCards.length,
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/kartu/assign - Mendaftarkan UID kartu ke penduduk
router.post('/kartu/assign', apiKeyAuth, assignKartuValidation, handleApiValidationErrors, async (req, res, next) => {
  try {
    const { uid_kartu, penduduk_id } = req.body;

    const updatedPenduduk = await kartuService.assignKartuApi(uid_kartu, penduduk_id, cache);

    console.log(
      `[KARTU ASSIGN] UID ${uid_kartu} berhasil didaftarkan untuk ${updatedPenduduk.nama}`,
    );

    // Emit WebSocket event untuk update real-time
    const io = req.app.get('io');
    io.to('admin-kartu').emit('card-assigned', {
      uid_kartu,
      penduduk: {
        id: updatedPenduduk.id,
        nama: updatedPenduduk.nama,
        nik: updatedPenduduk.nik,
      },
    });

    res.json({
      success: true,
      message: 'Kartu berhasil didaftarkan',
      data: {
        uid_kartu,
        penduduk: {
          id: updatedPenduduk.id,
          nama: updatedPenduduk.nama,
          nik: updatedPenduduk.nik,
        },
      },
    });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/kartu/unassign/:pendudukId - Hapus kartu dari penduduk
router.delete('/kartu/unassign/:pendudukId', apiKeyAuth, async (req, res, next) => {
  try {
    const { pendudukId } = req.params;

    const { penduduk, removedUid } = await kartuService.unassignKartu(pendudukId, cache);

    console.log(
      `[KARTU UNASSIGN] Kartu ${removedUid} dihapus dari ${penduduk.nama}`,
    );

    res.json({
      success: true,
      message: 'Kartu berhasil dihapus',
      data: {
        penduduk: penduduk.nama,
        removed_uid: removedUid,
      },
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/kartu/stats - Statistik kartu
router.get('/kartu/stats', async (req, res, next) => {
  try {
    const cacheKey = 'kartu_stats';
    const cachedStats = cache.get(cacheKey);

    if (cachedStats) {
      return res.json({
        success: true,
        data: cachedStats,
        source: 'cache',
      });
    }

    const stats = await kartuService.getKartuStats(cache);

    cache.set(cacheKey, stats, 60); // Cache for 1 minute

    res.json({
      success: true,
      data: stats,
      source: 'database',
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
