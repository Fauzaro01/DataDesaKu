const prisma = require('../prisma');
const { NotFoundError, ValidationError } = require('../errors');
const { normalizeAgama, normalizeStatusPerkawinan } = require('../enumMapper');

/**
 * Create a new pengajuan
 * @param {number} userId - User ID submitting the pengajuan
 * @param {object} data - Pengajuan data
 * @param {string} data.foto - Filename of uploaded photo
 * @returns {Promise<object>} Created pengajuan
 */
async function createPengajuan(userId, data) {
  // Check user is not already a penduduk (not soft-deleted)
  const existingPenduduk = await prisma.penduduk.findFirst({
    where: { userId, deletedAt: null },
  });

  if (existingPenduduk) {
    throw new ValidationError('Anda sudah terdaftar sebagai penduduk');
  }

  // Check NIK uniqueness (not taken by non-rejected pengajuan or by penduduk)
  const { nik } = data;

  const existingNIK = await prisma.pengajuanPenduduk.findFirst({
    where: {
      nik,
      NOT: {
        AND: [{ userId }, { status: 'DITOLAK' }],
      },
    },
  });

  const existingNIKPenduduk = await prisma.penduduk.findFirst({
    where: { nik, deletedAt: null },
  });

  if (existingNIK || existingNIKPenduduk) {
    throw new ValidationError('NIK sudah terdaftar dalam sistem');
  }

  // Check no pending pengajuan for user
  const existingUserPengajuan = await prisma.pengajuanPenduduk.findFirst({
    where: {
      userId,
      status: 'PENDING',
    },
  });

  if (existingUserPengajuan) {
    throw new ValidationError(
      'Anda sudah memiliki pengajuan yang sedang diproses',
    );
  }

  // Calculate age from tanggalLahir
  const birthDate = new Date(data.tanggalLahir);
  const today = new Date();
  let calculatedAge = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();

  if (
    monthDiff < 0 ||
    (monthDiff === 0 && today.getDate() < birthDate.getDate())
  ) {
    calculatedAge--;
  }

  // Create pengajuan
  const pengajuan = await prisma.pengajuanPenduduk.create({
    data: {
      nik,
      nama: data.nama,
      alamat: data.alamat,
      umur: calculatedAge,
      agama: normalizeAgama(data.agama),
      tanggalLahir: new Date(data.tanggalLahir),
      jenisKelamin: data.jenisKelamin,
      pekerjaan: data.pekerjaan,
      statusPerkawinan: normalizeStatusPerkawinan(data.statusPerkawinan),
      tempatLahir: data.tempatLahir,
      noTelepon: data.noTelepon || null,
      namaAyah: data.namaAyah || null,
      namaIbu: data.namaIbu || null,
      foto: data.foto,
      userId,
      desaId: data.desaId || 1,
      status: 'PENDING',
    },
  });

  return pengajuan;
}

/**
 * Get latest pengajuan for a user
 * @param {number} userId
 * @returns {Promise<object|null>} Pengajuan or null
 */
async function getPengajuanByUserId(userId) {
  return prisma.pengajuanPenduduk.findFirst({
    where: { userId },
    include: {
      approvedBy: {
        select: {
          nama: true,
        },
      },
    },
    orderBy: {
      createdAt: 'desc',
    },
  });
}

/**
 * Get pengajuan by ID
 * @param {number} id
 * @param {object} [options]
 * @param {boolean} [options.includeUser=false]
 * @returns {Promise<object>} Pengajuan
 */
async function getPengajuanById(id, { includeUser = false } = {}) {
  const include = {};
  if (includeUser) {
    include.user = true;
  }

  const pengajuan = await prisma.pengajuanPenduduk.findUnique({
    where: { id: parseInt(id) },
    include,
  });

  if (!pengajuan) {
    throw new NotFoundError('Pengajuan tidak ditemukan');
  }

  return pengajuan;
}

/**
 * Check if user can submit a pengajuan (not already penduduk, no pending)
 * @param {number} userId
 * @returns {Promise<{canSubmit: boolean, reason: string|null, pengajuanDitolak: object|null}>}
 */
async function checkCanSubmit(userId) {
  // Check if user is already a penduduk (not soft-deleted)
  const existingPenduduk = await prisma.penduduk.findFirst({
    where: { userId, deletedAt: null },
  });

  if (existingPenduduk) {
    return {
      canSubmit: false,
      reason: 'already_penduduk',
      pengajuanDitolak: null,
    };
  }

  // Get latest pengajuan
  const latestPengajuan = await prisma.pengajuanPenduduk.findFirst({
    where: { userId },
    orderBy: { createdAt: 'desc' },
  });

  if (latestPengajuan) {
    if (latestPengajuan.status === 'PENDING') {
      return {
        canSubmit: false,
        reason: 'pending_exists',
        pengajuanDitolak: null,
      };
    } else if (latestPengajuan.status === 'DISETUJUI') {
      return {
        canSubmit: false,
        reason: 'already_approved',
        pengajuanDitolak: null,
      };
    }
    // DITOLAK - can resubmit
    return {
      canSubmit: true,
      reason: null,
      pengajuanDitolak: latestPengajuan,
    };
  }

  return { canSubmit: true, reason: null, pengajuanDitolak: null };
}

/**
 * Get all pengajuan with pagination, search, and status filter (admin view)
 * @param {object} options
 * @param {string} [options.search]
 * @param {string} [options.status]
 * @param {number} [options.page=1]
 * @param {number} [options.limit=10]
 * @returns {Promise<{pengajuan: Array, total: number, totalPages: number, stats: object}>}
 */
async function getAllPengajuan({ search, status, page = 1, limit = 10 } = {}) {
  const offset = (parseInt(page) - 1) * limit;

  // Build where clause
  const where = {};
  if (status && ['PENDING', 'DISETUJUI', 'DITOLAK'].includes(status)) {
    where.status = status;
  }
  if (search) {
    where.OR = [
      { nama: { contains: search } },
      { nik: { contains: search } },
      { user: { email: { contains: search } } },
    ];
  }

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
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
      skip: offset,
      take: limit,
    }),
    prisma.pengajuanPenduduk.count({ where }),
  ]);

  // Get stats
  const statsRaw = await prisma.pengajuanPenduduk.groupBy({ by: ['status'], _count: true });
  const stats = {
    pending: statsRaw.find(s => s.status === 'PENDING')?._count || 0,
    disetujui: statsRaw.find(s => s.status === 'DISETUJUI')?._count || 0,
    ditolak: statsRaw.find(s => s.status === 'DITOLAK')?._count || 0,
  };

  const totalPages = Math.ceil(total / limit);

  return {
    pengajuan,
    total,
    totalPages,
    stats,
  };
}

/**
 * Get pengajuan statistics
 * @returns {Promise<object>} Stats by status
 */
async function getPengajuanStats() {
  const [pending, disetujui, ditolak] = await Promise.all([
    prisma.pengajuanPenduduk.count({ where: { status: 'PENDING' } }),
    prisma.pengajuanPenduduk.count({ where: { status: 'DISETUJUI' } }),
    prisma.pengajuanPenduduk.count({ where: { status: 'DITOLAK' } }),
  ]);

  return { pending, disetujui, ditolak };
}

/**
 * Approve a pengajuan - transaction: update status + create penduduk
 * @param {number} pengajuanId
 * @param {number} adminId
 * @returns {Promise<{updatedPengajuan: object, newPenduduk: object}>}
 */
async function approvePengajuan(pengajuanId, adminId) {
  const parsedId = parseInt(pengajuanId);

  // Check pengajuan exists and is pending
  const pengajuan = await prisma.pengajuanPenduduk.findUnique({
    where: { id: parsedId },
    include: { user: true },
  });

  if (!pengajuan) {
    throw new NotFoundError('Pengajuan tidak ditemukan');
  }

  if (pengajuan.status !== 'PENDING') {
    throw new ValidationError('Pengajuan sudah diproses sebelumnya');
  }

  // Check NIK not already in penduduk table (not soft-deleted)
  const existingPenduduk = await prisma.penduduk.findFirst({
    where: { nik: pengajuan.nik, deletedAt: null },
  });

  if (existingPenduduk) {
    throw new ValidationError('NIK sudah terdaftar sebagai penduduk');
  }

  // Transaction: update pengajuan + create penduduk
  const result = await prisma.$transaction(async (tx) => {
    // 1. Update pengajuan status
    const updatedPengajuan = await tx.pengajuanPenduduk.update({
      where: { id: parsedId },
      data: {
        status: 'DISETUJUI',
        approvedAt: new Date(),
        approvedById: adminId,
      },
    });

    // 2. Create new penduduk from pengajuan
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
        foto: pengajuan.foto,
        userId: pengajuan.userId,
        desaId: pengajuan.desaId || 1,
      },
    });

    return { updatedPengajuan, newPenduduk };
  });

  return { ...result, pengajuan };
}

/**
 * Reject a pengajuan
 * @param {number} pengajuanId
 * @param {number} adminId
 * @param {string} [catatan] - Admin notes
 * @returns {Promise<object>} Rejected pengajuan with nama
 */
async function rejectPengajuan(pengajuanId, adminId, catatan) {
  const parsedId = parseInt(pengajuanId);

  // Check pengajuan exists and is pending
  const pengajuan = await prisma.pengajuanPenduduk.findUnique({
    where: { id: parsedId },
  });

  if (!pengajuan) {
    throw new NotFoundError('Pengajuan tidak ditemukan');
  }

  if (pengajuan.status !== 'PENDING') {
    throw new ValidationError('Pengajuan sudah diproses sebelumnya');
  }

  // Update status
  await prisma.pengajuanPenduduk.update({
    where: { id: parsedId },
    data: {
      status: 'DITOLAK',
      approvedAt: new Date(),
      approvedById: adminId,
      catatanAdmin: catatan || null,
    },
  });

  return pengajuan;
}

/**
 * Delete a rejected pengajuan for a user
 * @param {number} userId
 * @returns {Promise<object>} Deleted pengajuan
 */
async function deletePengajuan(userId) {
  // Find rejected pengajuan for user
  const pengajuan = await prisma.pengajuanPenduduk.findFirst({
    where: {
      userId,
      status: 'DITOLAK',
    },
  });

  if (!pengajuan) {
    throw new ValidationError('Tidak ada pengajuan yang dapat dihapus');
  }

  await prisma.pengajuanPenduduk.delete({
    where: { id: pengajuan.id },
  });

  return pengajuan;
}

module.exports = {
  createPengajuan,
  getPengajuanByUserId,
  getPengajuanById,
  checkCanSubmit,
  getAllPengajuan,
  getPengajuanStats,
  approvePengajuan,
  rejectPengajuan,
  deletePengajuan,
};
