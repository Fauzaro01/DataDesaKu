const prisma = require('../prisma');

/**
 * Get real-time dashboard statistics
 */
async function getDashboardStats() {
  const [
    totalPenduduk,
    totalUsers,
    pengajuanPending,
    pengajuanDisetujui,
    pengajuanDitolak,
    pendudukWithCard,
    recentPengajuan,
    recentPenduduk,
  ] = await Promise.all([
    prisma.penduduk.count({ where: { deletedAt: null } }),
    prisma.user.count({ where: { isActive: true } }),
    prisma.pengajuanPenduduk.count({ where: { status: 'PENDING' } }),
    prisma.pengajuanPenduduk.count({ where: { status: 'DISETUJUI' } }),
    prisma.pengajuanPenduduk.count({ where: { status: 'DITOLAK' } }),
    prisma.penduduk.count({ where: { uidKartu: { not: null }, deletedAt: null } }),
    prisma.pengajuanPenduduk.findMany({
      take: 10,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, nama: true, email: true } },
        approvedBy: { select: { id: true, nama: true } },
      },
    }),
    prisma.penduduk.findMany({
      take: 10,
      orderBy: { createdAt: 'desc' },
      where: { deletedAt: null },
      select: {
        id: true,
        nama: true,
        nik: true,
        jenisKelamin: true,
        agama: true,
        pekerjaan: true,
        createdAt: true,
      },
    }),
  ]);

  return {
    totalPenduduk,
    totalUsers,
    pengajuan: {
      pending: pengajuanPending,
      disetujui: pengajuanDisetujui,
      ditolak: pengajuanDitolak,
      total: pengajuanPending + pengajuanDisetujui + pengajuanDitolak,
    },
    kartu: {
      withCard: pendudukWithCard,
      withoutCard: totalPenduduk - pendudukWithCard,
      percentage: totalPenduduk > 0 ? Math.round((pendudukWithCard / totalPenduduk) * 100) : 0,
    },
    recentActivity: {
      pengajuan: recentPengajuan,
      penduduk: recentPenduduk,
    },
  };
}

/**
 * Get statistics for charts - gender distribution
 */
async function getGenderStats() {
  const stats = await prisma.penduduk.groupBy({
    by: ['jenisKelamin'],
    where: { deletedAt: null },
    _count: true,
  });

  return stats.reduce((acc, item) => {
    acc[item.jenisKelamin] = item._count;
    return acc;
  }, {});
}

/**
 * Get statistics for charts - agama distribution
 */
async function getAgamaStats() {
  const stats = await prisma.pengajuanPenduduk.groupBy({
    by: ['agama'],
    _count: true,
  });

  return stats.reduce((acc, item) => {
    acc[item.agama] = item._count;
    return acc;
  }, {});
}

/**
 * Get statistics for charts - pekerjaan distribution (top 10)
 */
async function getPekerjaanStats() {
  const stats = await prisma.penduduk.groupBy({
    by: ['pekerjaan'],
    where: { deletedAt: null },
    _count: true,
    orderBy: { _count: { pekerjaan: 'desc' } },
    take: 10,
  });

  return stats.reduce((acc, item) => {
    acc[item.pekerjaan] = item._count;
    return acc;
  }, {});
}

/**
 * Get statistics for charts - pengajuan trend (last 30 days)
 */
async function getPengajuanTrend(days = 30) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  const pengajuan = await prisma.pengajuanPenduduk.findMany({
    where: {
      createdAt: { gte: startDate },
    },
    select: {
      createdAt: true,
      status: true,
    },
  });

  // Group by date and status
  const dailyStats = {};
  pengajuan.forEach(p => {
    const date = p.createdAt.toISOString().split('T')[0];
    if (!dailyStats[date]) {
      dailyStats[date] = { PENDING: 0, DISETUJUI: 0, DITOLAK: 0 };
    }
    dailyStats[date][p.status]++;
  });

  // Fill missing dates
  const result = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];
    result.push({
      date: dateStr,
      ...(dailyStats[dateStr] || { PENDING: 0, DISETUJUI: 0, DITOLAK: 0 }),
    });
  }

  return result;
}

/**
 * Get kartu distribution by agama
 */
async function getKartuByAgama() {
  const stats = await prisma.penduduk.groupBy({
    by: ['agama', 'uidKartu'],
    where: { deletedAt: null },
    _count: true,
  });

  const result = {};
  stats.forEach(item => {
    if (!result[item.agama]) {
      result[item.agama] = { withCard: 0, withoutCard: 0 };
    }
    if (item.uidKartu) {
      result[item.agama].withCard += item._count;
    } else {
      result[item.agama].withoutCard += item._count;
    }
  });

  return result;
}

/**
 * Get user registration trend
 */
async function getUserRegistrationTrend(days = 30) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  const users = await prisma.user.findMany({
    where: {
      createdAt: { gte: startDate },
      isActive: true,
    },
    select: { createdAt: true, role: true },
  });

  const dailyStats = {};
  users.forEach(u => {
    const date = u.createdAt.toISOString().split('T')[0];
    if (!dailyStats[date]) {
      dailyStats[date] = { ADMIN: 0, USER: 0 };
    }
    dailyStats[date][u.role]++;
  });

  const result = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];
    result.push({
      date: dateStr,
      ...(dailyStats[dateStr] || { ADMIN: 0, USER: 0 }),
    });
  }

  return result;
}

/**
 * Get all chart data in one call
 */
async function getAllChartData() {
  const [
    genderStats,
    agamaStats,
    pekerjaanStats,
    pengajuanTrend,
    kartuByAgama,
    userTrend,
  ] = await Promise.all([
    getGenderStats(),
    getAgamaStats(),
    getPekerjaanStats(),
    getPengajuanTrend(),
    getKartuByAgama(),
    getUserRegistrationTrend(),
  ]);

  return {
    gender: genderStats,
    agama: agamaStats,
    pekerjaan: pekerjaanStats,
    pengajuanTrend,
    kartuByAgama,
    userTrend,
  };
}

module.exports = {
  getDashboardStats,
  getGenderStats,
  getAgamaStats,
  getPekerjaanStats,
  getPengajuanTrend,
  getKartuByAgama,
  getUserRegistrationTrend,
  getAllChartData,
};