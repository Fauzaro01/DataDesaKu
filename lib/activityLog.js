const prisma = require('../lib/prisma');

/**
 * Mencatat aktivitas user ke tabel ActivityLog
 * @param {object} options
 * @param {number|null} options.userId   - ID user yang melakukan aksi
 * @param {string}      options.action   - Nama aksi (CREATE, UPDATE, DELETE, APPROVE, dll)
 * @param {string}      options.tableName - Nama tabel yang dikenai aksi
 * @param {string|null} options.recordId  - ID record yang dikenai aksi
 * @param {object|null} options.oldValues - Nilai sebelum perubahan
 * @param {object|null} options.newValues - Nilai sesudah perubahan
 * @param {object}      options.req       - Express request object (untuk IP & user agent)
 */
const logActivity = async ({
  userId = null,
  action,
  tableName,
  recordId = null,
  oldValues = null,
  newValues = null,
  req = null,
}) => {
  try {
    await prisma.activityLog.create({
      data: {
        userId: userId ? parseInt(userId) : null,
        desaId: req?.user?.desaId || 1,
        action,
        tableName,
        recordId: recordId ? String(recordId) : null,
        oldValues: oldValues ? JSON.stringify(oldValues) : null,
        newValues: newValues ? JSON.stringify(newValues) : null,
        ipAddress: req ? req.ip || req.connection?.remoteAddress || null : null,
        userAgent: req ? req.headers?.['user-agent'] || null : null,
      },
    });
  } catch (err) {
    // Jangan sampai error log merusak flow utama aplikasi
    console.error('[ActivityLog] Gagal menulis log:', err.message);
  }
};

module.exports = { logActivity };
