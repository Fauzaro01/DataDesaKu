const prisma = require('../prisma');
const { NotFoundError, ValidationError } = require('../errors');
const { normalizeAgama, normalizeStatusPerkawinan } = require('../enumMapper');

/**
 * Get all penduduk with pagination and search
 * @param {object} options
 * @param {string} [options.search] - Search term
 * @param {number} [options.page=1] - Page number
 * @param {number} [options.limit=10] - Items per page
 * @param {object} [options.orderBy] - Prisma orderBy object
 * @returns {Promise<{penduduk: Array, total: number, totalPages: number}>}
 */
async function getAllPenduduk({ search, page = 1, limit = 10, orderBy } = {}) {
  const offset = (page - 1) * limit;

  // Build query conditions
  const where = search
    ? {
      deletedAt: null,
      OR: [
        { nama: { contains: search } },
        { nik: { contains: search } },
        { alamat: { contains: search } },
      ],
    }
    : { deletedAt: null };

  const sort = orderBy || { createdAt: 'desc' };

  const [penduduk, total] = await Promise.all([
    prisma.penduduk.findMany({
      where,
      include: {
        user: {
          select: {
            nama: true,
            email: true,
          },
        },
      },
      orderBy: sort,
      skip: offset,
      take: limit,
    }),
    prisma.penduduk.count({ where }),
  ]);

  const totalPages = Math.ceil(total / limit);

  return { penduduk, total, totalPages };
}

/**
 * Get penduduk by ID
 * @param {number} id
 * @param {object} [options] - Additional query options
 * @param {boolean} [options.includeUser=false] - Include user relation
 * @returns {Promise<object>} Penduduk
 */
async function getPendudukById(id, { includeUser = false } = {}) {
  const include = includeUser
    ? {
      user: {
        select: {
          nama: true,
          email: true,
          createdAt: true,
        },
      },
    }
    : undefined;

  const penduduk = await prisma.penduduk.findFirst({
    where: { id: parseInt(id), deletedAt: null },
    include,
  });

  if (!penduduk) {
    throw new NotFoundError('Data penduduk tidak ditemukan');
  }

  return penduduk;
}

/**
 * Create a new penduduk
 * @param {object} data - Penduduk data
 * @returns {Promise<object>} Created penduduk
 */
async function createPenduduk(data) {
  const { nik, uidKartu } = data;

  // Check NIK uniqueness (excluding soft-deleted)
  const existingNIK = await prisma.penduduk.findFirst({
    where: { nik, deletedAt: null },
  });

  if (existingNIK) {
    throw new ValidationError('NIK sudah terdaftar');
  }

  // Check UID uniqueness if provided (excluding soft-deleted)
  if (uidKartu) {
    const existingUID = await prisma.penduduk.findFirst({
      where: { uidKartu, deletedAt: null },
    });

    if (existingUID) {
      throw new ValidationError('UID Kartu sudah digunakan');
    }
  }

  const newPenduduk = await prisma.penduduk.create({
    data: {
      ...data,
      desaId: data.desaId || 1,
      agama: normalizeAgama(data.agama),
      statusPerkawinan: normalizeStatusPerkawinan(data.statusPerkawinan),
      tanggalLahir: new Date(data.tanggalLahir),
      noTelepon: data.noTelepon || null,
      namaAyah: data.namaAyah || null,
      namaIbu: data.namaIbu || null,
      uidKartu: data.uidKartu || null,
    },
  });

  return newPenduduk;
}

/**
 * Update an existing penduduk
 * @param {number} id - Penduduk ID
 * @param {object} data - Updated data
 * @returns {Promise<object>} Updated penduduk
 */
async function updatePenduduk(id, data) {
  const parsedId = parseInt(id);

  // Check if penduduk exists (not soft-deleted)
  const existingPenduduk = await prisma.penduduk.findFirst({
    where: { id: parsedId, deletedAt: null },
  });

  if (!existingPenduduk) {
    throw new NotFoundError('Data penduduk tidak ditemukan');
  }

  // Check NIK uniqueness if changed (excluding soft-deleted)
  if (data.nik && data.nik !== existingPenduduk.nik) {
    const duplicateNIK = await prisma.penduduk.findFirst({
      where: { nik: data.nik, deletedAt: null },
    });

    if (duplicateNIK) {
      throw new ValidationError('NIK sudah digunakan oleh penduduk lain');
    }
  }

  // Check UID uniqueness if changed (excluding soft-deleted)
  if (data.uidKartu && data.uidKartu !== existingPenduduk.uidKartu) {
    const duplicateUID = await prisma.penduduk.findFirst({
      where: { uidKartu: data.uidKartu, deletedAt: null },
    });

    if (duplicateUID) {
      throw new ValidationError('UID Kartu sudah digunakan oleh penduduk lain');
    }
  }

  const updateData = {
    ...data,
    agama: data.agama ? normalizeAgama(data.agama) : undefined,
    statusPerkawinan: data.statusPerkawinan ? normalizeStatusPerkawinan(data.statusPerkawinan) : undefined,
    tanggalLahir: data.tanggalLahir
      ? new Date(data.tanggalLahir)
      : undefined,
    noTelepon: data.noTelepon || null,
    namaAyah: data.namaAyah || null,
    namaIbu: data.namaIbu || null,
    uidKartu: data.uidKartu || null,
  };

  const updatedPenduduk = await prisma.penduduk.update({
    where: { id: parsedId },
    data: updateData,
  });

  return { updatedPenduduk, existingPenduduk };
}

/**
 * Soft delete a penduduk (set deletedAt to current time)
 * @param {number} id - Penduduk ID
 * @returns {Promise<object>} Soft-deleted penduduk
 */
async function deletePenduduk(id) {
  const parsedId = parseInt(id);

  const penduduk = await prisma.penduduk.findFirst({
    where: { id: parsedId, deletedAt: null },
  });

  if (!penduduk) {
    throw new NotFoundError('Data penduduk tidak ditemukan');
  }

  await prisma.penduduk.update({
    where: { id: parsedId },
    data: { deletedAt: new Date() },
  });

  return penduduk;
}

/**
 * Get all soft-deleted penduduk with pagination
 * @param {object} options
 * @param {number} [options.page=1] - Page number
 * @param {number} [options.limit=10] - Items per page
 * @returns {Promise<{penduduk: Array, total: number, totalPages: number}>}
 */
async function getDeletedPenduduk({ page = 1, limit = 10 } = {}) {
  const offset = (page - 1) * limit;
  const where = { deletedAt: { not: null } };

  const [penduduk, total] = await Promise.all([
    prisma.penduduk.findMany({
      where,
      include: {
        user: {
          select: {
            nama: true,
            email: true,
          },
        },
      },
      orderBy: { deletedAt: 'desc' },
      skip: offset,
      take: limit,
    }),
    prisma.penduduk.count({ where }),
  ]);

  const totalPages = Math.ceil(total / limit);

  return { penduduk, total, totalPages };
}

/**
 * Restore a soft-deleted penduduk (set deletedAt to null)
 * @param {number} id - Penduduk ID
 * @returns {Promise<object>} Restored penduduk
 */
async function restorePenduduk(id) {
  const parsedId = parseInt(id);

  const penduduk = await prisma.penduduk.findFirst({
    where: { id: parsedId, deletedAt: { not: null } },
  });

  if (!penduduk) {
    throw new NotFoundError('Data penduduk tidak ditemukan di sampah');
  }

  const restoredPenduduk = await prisma.penduduk.update({
    where: { id: parsedId },
    data: { deletedAt: null },
  });

  return restoredPenduduk;
}

/**
 * Permanently delete a penduduk from the database
 * @param {number} id - Penduduk ID
 * @returns {Promise<object>} Deleted penduduk
 */
async function permanentDeletePenduduk(id) {
  const parsedId = parseInt(id);

  const penduduk = await prisma.penduduk.findUnique({
    where: { id: parsedId },
  });

  if (!penduduk) {
    throw new NotFoundError('Data penduduk tidak ditemukan');
  }

  await prisma.penduduk.delete({
    where: { id: parsedId },
  });

  return penduduk;
}

/**
 * Get penduduk statistics
 * @returns {Promise<object>} Stats object
 */
async function getPendudukStats() {
  const total = await prisma.penduduk.count({
    where: { deletedAt: null },
  });

  return { total };
}

module.exports = {
  getAllPenduduk,
  getPendudukById,
  createPenduduk,
  updatePenduduk,
  deletePenduduk,
  getDeletedPenduduk,
  restorePenduduk,
  permanentDeletePenduduk,
  getPendudukStats,
};
