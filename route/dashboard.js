const express = require('express');
const { ensureAuthenticated, ensureAdmin } = require('../config/passport');
const dashboardService = require('../lib/services/dashboardService');
const { userLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

// All routes require authentication
router.use(ensureAuthenticated);
router.use(ensureAdmin);
router.use(userLimiter);

// Get all dashboard statistics
router.get('/stats', async (req, res, next) => {
  try {
    const stats = await dashboardService.getDashboardStats();
    res.json({ success: true, data: stats });
  } catch (error) {
    next(error);
  }
});

// Get all chart data
router.get('/charts', async (req, res, next) => {
  try {
    const charts = await dashboardService.getAllChartData();
    res.json({ success: true, data: charts });
  } catch (error) {
    next(error);
  }
});

// Get specific chart data
router.get('/charts/gender', async (req, res, next) => {
  try {
    const data = await dashboardService.getGenderStats();
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

router.get('/charts/agama', async (req, res, next) => {
  try {
    const data = await dashboardService.getAgamaStats();
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

router.get('/charts/pekerjaan', async (req, res, next) => {
  try {
    const data = await dashboardService.getPekerjaanStats();
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

router.get('/charts/pengajuan-trend', async (req, res, next) => {
  try {
    const days = parseInt(req.query.days) || 30;
    const data = await dashboardService.getPengajuanTrend(days);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

router.get('/charts/kartu-by-agama', async (req, res, next) => {
  try {
    const data = await dashboardService.getKartuByAgama();
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

router.get('/charts/user-trend', async (req, res, next) => {
  try {
    const days = parseInt(req.query.days) || 30;
    const data = await dashboardService.getUserRegistrationTrend(days);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

// WebSocket event for real-time updates
router.post('/realtime/stats', async (req, res, next) => {
  try {
    const stats = await dashboardService.getDashboardStats();
    const io = req.app.get('io');
    if (io) {
      io.to('admin-dashboard').emit('stats-update', stats);
    }
    res.json({ success: true, data: stats });
  } catch (error) {
    next(error);
  }
});

module.exports = router;