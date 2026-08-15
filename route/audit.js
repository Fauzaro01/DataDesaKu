const express = require('express');
const router = express.Router();
const { ensureAuthenticated, ensureAdmin } = require('../config/passport');
const audit = require('../lib/audit');
const { apiLimiter, userLimiter } = require('../middleware/rateLimiter');

// Apply rate limiting
router.use(apiLimiter);

// GDPR: Export own data
router.get('/export/my-data', userLimiter, ensureAuthenticated, async (req, res, next) => {
  try {
    const data = await audit.exportUserData(req.user.id, req.user.desaId);
    const file = audit.generateExportFile(data, 'json');
    
    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="my-data-${new Date().toISOString().split('T')[0]}.json"`);
    res.send(file.content);
  } catch (error) {
    next(error);
  }
});

// GDPR: Request data deletion (anonymization)
router.post('/delete/my-data', userLimiter, ensureAuthenticated, async (req, res, next) => {
  try {
    const result = await audit.anonymizeUserData(req.user.id, req.user.desaId);
    
    // Logout user after anonymization
    req.logout((err) => {
      if (err) return next(err);
      req.flash('success', 'Data Anda telah dianonimkan dan dihapus');
      res.redirect('/');
    });
  } catch (error) {
    next(error);
  }
});

// Admin: Export all desa data
router.get('/export/desa/:desaId', ensureAuthenticated, ensureAdmin, async (req, res, next) => {
  try {
    const { desaId } = req.params;
    
    // Check if admin has access to this desa
    if (req.user.role === 'ADMIN' && req.user.desaId !== parseInt(desaId)) {
      return res.status(403).json({ success: false, message: 'Akses ditolak' });
    }

    const data = await audit.exportDesaData(desaId);
    const file = audit.generateExportFile(data, 'json');
    
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="desa-${desaId}-export-${new Date().toISOString().split('T')[0]}.json"`);
    res.send(file.content);
  } catch (error) {
    next(error);
  }
});

// Admin: Anonymize user data (GDPR request)
router.post('/anonymize/:userId', ensureAuthenticated, ensureAdmin, async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { desaId } = req.body;

    // Check access
    if (req.user.desaId !== parseInt(desaId)) {
      return res.status(403).json({ success: false, message: 'Akses ditolak' });
    }

    const result = await audit.anonymizeUserData(userId, desaId);
    res.json({ success: true, message: 'Data user berhasil dianonimkan' });
  } catch (error) {
    next(error);
  }
});

// Admin: Get audit statistics
router.get('/stats', ensureAuthenticated, ensureAdmin, async (req, res, next) => {
  try {
    const desaId = req.user.role === 'ADMIN' ? req.user.desaId : null;
    const stats = await audit.getAuditStats(desaId);
    res.json({ success: true, data: stats });
  } catch (error) {
    next(error);
  }
});

// Admin: Purge old activity logs
router.post('/purge', ensureAuthenticated, ensureAdmin, async (req, res, next) => {
  try {
    const result = await audit.purgeOldActivityLogs();
    res.json({ success: true, message: `Berhasil menghapus ${result.deletedCount} log lama`, data: result });
  } catch (error) {
    next(error);
  }
});

// Admin: Generate compliance report
router.get('/compliance-report', ensureAuthenticated, ensureAdmin, async (req, res, next) => {
  try {
    const desaId = req.user.desaId;
    const report = await audit.generateComplianceReport(desaId);
    res.json({ success: true, data: report });
  } catch (error) {
    next(error);
  }
});

module.exports = router;