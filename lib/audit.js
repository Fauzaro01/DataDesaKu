const prisma = require('../prisma');
const { logActivity, logError } = require('./logger');

/**
 * Audit Trail & Compliance Module
 * Provides GDPR-compliant data export, audit logging, and data retention
 */

const RETENTION_DAYS = parseInt(process.env.AUDIT_RETENTION_DAYS) || 365 * 7; // 7 years default

/**
 * Export all data for a user (GDPR Article 15 - Right of Access)
 */
async function exportUserData(userId, desaId = null) {
  try {
    const where = { userId: parseInt(userId) };
    if (desaId) where.desaId = parseInt(desaId);

    const [
      user,
      penduduk,
      pengajuan,
      activityLogs,
    ] = await Promise.all([
      prisma.user.findUnique({
        where: { id: parseInt(userId) },
        select: {
          id: true,
          email: true,
          nama: true,
          role: true,
          isActive: true,
          lastLogin: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
      prisma.penduduk.findMany({
        where,
        include: {
          user: { select: { id: true, nama: true, email: true } },
        },
      }),
      prisma.pengajuanPenduduk.findMany({
        where,
        include: {
          approvedBy: { select: { id: true, nama: true, email: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.activityLog.findMany({
        where: { userId: parseInt(userId) },
        orderBy: { createdAt: 'desc' },
        take: 1000,
      }),
    ]);

    return {
      exportedAt: new Date().toISOString(),
      user,
      penduduk: penduduk.map(p => ({
        ...p,
        deletedAt: p.deletedAt?.toISOString?.() || p.deletedAt,
        createdAt: p.createdAt?.toISOString?.() || p.createdAt,
        updatedAt: p.updatedAt?.toISOString?.() || p.updatedAt,
      })),
      pengajuan: pengajuan.map(p => ({
        ...p,
        createdAt: p.createdAt?.toISOString?.() || p.createdAt,
        updatedAt: p.updatedAt?.toISOString?.() || p.updatedAt,
        approvedAt: p.approvedAt?.toISOString?.() || p.approvedAt,
      })),
      activityLogs: activityLogs.map(a => ({
        ...a,
        createdAt: a.createdAt?.toISOString?.() || a.createdAt,
      })),
    };
  } catch (err) {
    logError(err, { context: 'exportUserData', userId });
    throw err;
  }
}

/**
 * Export all data for a desa (admin use)
 */
async function exportDesaData(desaId) {
  try {
    const [
      desa,
      users,
      penduduk,
      pengajuan,
      activityLogs,
      infoDesa,
    ] = await Promise.all([
      prisma.desa.findUnique({ where: { id: parseInt(desaId) } }),
      prisma.user.findMany({ where: { desaId: parseInt(desaId) } }),
      prisma.penduduk.findMany({ where: { desaId: parseInt(desaId) } }),
      prisma.pengajuanPenduduk.findMany({ 
        where: { desaId: parseInt(desaId) },
        include: { user: true, approvedBy: true },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.activityLog.findMany({ 
        where: { desaId: parseInt(desaId) },
        orderBy: { createdAt: 'desc' },
        take: 5000,
      }),
      prisma.infoDesa.findUnique({ where: { desaId: parseInt(desaId) } }),
    ]);

    return {
      exportedAt: new Date().toISOString(),
      desa,
      users: users.map(u => ({ ...u, password: '[REDACTED]' })),
      penduduk,
      pengajuan,
      activityLogs,
      infoDesa,
    };
  } catch (err) {
    logError(err, { context: 'exportDesaData', desaId });
    throw err;
  }
}

/**
 * Anonymize user data (GDPR Article 17 - Right to Erasure)
 * Keeps audit trail but removes PII
 */
async function anonymizeUserData(userId, desaId = null) {
  try {
    const where = { userId: parseInt(userId) };
    if (desaId) where.desaId = parseInt(desaId);

    await prisma.$transaction(async (tx) => {
      // Anonymize penduduk
      await tx.penduduk.updateMany({
        where,
        data: {
          nama: 'ANONYMIZED',
          nik: `ANON_${Date.now()}`,
          alamat: 'ANONYMIZED',
          tempatLahir: 'ANONYMIZED',
          noTelepon: null,
          namaAyah: null,
          namaIbu: null,
          foto: null,
          uidKartu: null,
          userId: null,
        },
      });

      // Anonymize pengajuan
      await tx.pengajuanPenduduk.updateMany({
        where,
        data: {
          nama: 'ANONYMIZED',
          nik: `ANON_${Date.now()}`,
          alamat: 'ANONYMIZED',
          tempatLahir: 'ANONYMIZED',
          noTelepon: null,
          namaAyah: null,
          namaIbu: null,
          foto: null,
        },
      });

      // Anonymize user
      await tx.user.update({
        where: { id: parseInt(userId) },
        data: {
          nama: 'ANONYMIZED USER',
          email: `anonymized_${userId}@deleted.local`,
          password: 'deleted',
          isActive: false,
          resetToken: null,
          resetTokenExpiry: null,
        },
      });

      // Update activity logs to remove PII
      await tx.activityLog.updateMany({
        where: { userId: parseInt(userId) },
        data: {
          userId: null,
          oldValues: '{"anonymized": true}',
          newValues: '{"anonymized": true}',
        },
      });
    });

    return { success: true, message: 'User data anonymized successfully' };
  } catch (err) {
    logError(err, { context: 'anonymizeUserData', userId });
    throw err;
  }
}

/**
 * Delete old activity logs based on retention policy
 */
async function purgeOldActivityLogs() {
  try {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - RETENTION_DAYS);

    const result = await prisma.activityLog.deleteMany({
      where: {
        createdAt: { lt: cutoffDate },
      },
    });

    return {
      success: true,
      deletedCount: result.count,
      cutoffDate: cutoffDate.toISOString(),
    };
  } catch (err) {
    logError(err, { context: 'purgeOldActivityLogs' });
    throw err;
  }
}

/**
 * Get audit statistics
 */
async function getAuditStats(desaId = null) {
  try {
    const where = desaId ? { desaId: parseInt(desaId) } : {};

    const [
      totalLogs,
      logsByAction,
      logsByTable,
      oldestLog,
      newestLog,
    ] = await Promise.all([
      prisma.activityLog.count({ where }),
      prisma.activityLog.groupBy({
        by: ['action'],
        where,
        _count: true,
      }),
      prisma.activityLog.groupBy({
        by: ['tableName'],
        where,
        _count: true,
      }),
      prisma.activityLog.findFirst({
        where,
        orderBy: { createdAt: 'asc' },
        select: { createdAt: true, action: true, tableName: true },
      }),
      prisma.activityLog.findFirst({
        where,
        orderBy: { createdAt: 'desc' },
        select: { createdAt: true, action: true, tableName: true },
      }),
    ]);

    return {
      totalLogs,
      logsByAction: logsByAction.reduce((acc, item) => {
        acc[item.action] = item._count;
        return acc;
      }, {}),
      logsByTable: logsByTable.reduce((acc, item) => {
        acc[item.tableName] = item._count;
        return acc;
      }, {}),
      dateRange: {
        oldest: oldestLog?.createdAt?.toISOString?.() || null,
        newest: newestLog?.createdAt?.toISOString?.() || null,
      },
      retentionDays: RETENTION_DAYS,
    };
  } catch (err) {
    logError(err, { context: 'getAuditStats', desaId });
    throw err;
  }
}

/**
 * Export data as JSON file
 */
function generateExportFile(data, format = 'json') {
  if (format === 'json') {
    return {
      content: JSON.stringify(data, null, 2),
      mimeType: 'application/json',
      extension: 'json',
    };
  }
  throw new Error('Unsupported format');
}

/**
 * Generate compliance report
 */
async function generateComplianceReport(desaId) {
  try {
    const [auditStats, userCount, pendudukCount, pengajuanStats] = await Promise.all([
      getAuditStats(desaId),
      prisma.user.count({ where: desaId ? { desaId: parseInt(desaId) } : {} }),
      prisma.penduduk.count({ where: desaId ? { desaId: parseInt(desaId), deletedAt: null } : { deletedAt: null } }),
      prisma.pengajuanPenduduk.groupBy({
        by: ['status'],
        where: desaId ? { desaId: parseInt(desaId) } : {},
        _count: true,
      }),
    ]);

    return {
      generatedAt: new Date().toISOString(),
      desaId,
      summary: {
        totalUsers: await prisma.user.count({ where: desaId ? { desaId: parseInt(desaId) } : {} }),
        activeUsers: await prisma.user.count({ where: { isActive: true, ...(desaId ? { desaId: parseInt(desaId) } : {}) } }),
        totalPenduduk: await prisma.penduduk.count({ where: desaId ? { desaId: parseInt(desaId), deletedAt: null } : { deletedAt: null } }),
        totalPengajuan: await prisma.pengajuanPenduduk.count({ where: desaId ? { desaId: parseInt(desaId) } : {} }),
      },
      audit: auditStats,
      retentionPolicy: {
        retentionDays: RETENTION_DAYS,
        nextPurgeDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      },
      dataIntegrity: {
        orphanedPenduduk: await prisma.penduduk.count({ where: { userId: null, deletedAt: null } }),
        orphanedPengajuan: await prisma.pengajuanPenduduk.count({ where: { userId: { notIn: await prisma.user.findMany({ select: { id: true } }).then(u => u.map(u => u.id)) } } }),
      },
    };
  } catch (err) {
    logError(err, { context: 'generateComplianceReport', desaId });
    throw err;
  }
}

module.exports = {
  exportUserData,
  exportDesaData,
  anonymizeUserData,
  purgeOldActivityLogs,
  getAuditStats,
  generateExportFile,
  generateComplianceReport,
  RETENTION_DAYS,
};