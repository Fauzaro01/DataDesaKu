const prisma = require("../prisma");
const { NotFoundError, ValidationError } = require("../errors");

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
        OR: [
          { nama: { contains: search } },
          { nik: { contains: search } },
          { alamat: { contains: search } },
        ],
      }
    : {};

  const sort = orderBy || { createdAt: "desc" };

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

  const penduduk = await prisma.penduduk.findUnique({
    where: { id: parseInt(id) },
    include,
  });

  if (!penduduk) {
    throw new NotFoundError("Data penduduk tidak ditemukan");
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

  // Check NIK uniqueness
  const existingNIK = await prisma.penduduk.findUnique({
    where: { nik },
  });

  if (existingNIK) {
    throw new ValidationError("NIK sudah terdaftar");
  }

  // Check UID uniqueness if provided
  if (uidKartu) {
    const existingUID = await prisma.penduduk.findUnique({
      where: { uidKartu },
    });

    if (existingUID) {
      throw new ValidationError("UID Kartu sudah digunakan");
    }
  }

  const newPenduduk = await prisma.penduduk.create({
    data: {
      ...data,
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

  // Check if penduduk exists
  const existingPenduduk = await prisma.penduduk.findUnique({
    where: { id: parsedId },
  });

  if (!existingPenduduk) {
    throw new NotFoundError("Data penduduk tidak ditemukan");
  }

  // Check NIK uniqueness if changed
  if (data.nik && data.nik !== existingPenduduk.nik) {
    const duplicateNIK = await prisma.penduduk.findUnique({
      where: { nik: data.nik },
    });

    if (duplicateNIK) {
      throw new ValidationError("NIK sudah digunakan oleh penduduk lain");
    }
  }

  // Check UID uniqueness if changed
  if (data.uidKartu && data.uidKartu !== existingPenduduk.uidKartu) {
    const duplicateUID = await prisma.penduduk.findUnique({
      where: { uidKartu: data.uidKartu },
    });

    if (duplicateUID) {
      throw new ValidationError("UID Kartu sudah digunakan oleh penduduk lain");
    }
  }

  const updateData = {
    ...data,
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
 * Delete a penduduk
 * @param {number} id - Penduduk ID
 * @returns {Promise<object>} Deleted penduduk
 */
async function deletePenduduk(id) {
  const parsedId = parseInt(id);

  const penduduk = await prisma.penduduk.findUnique({
    where: { id: parsedId },
  });

  if (!penduduk) {
    throw new NotFoundError("Data penduduk tidak ditemukan");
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
  const total = await prisma.penduduk.count();

  return { total };
}

module.exports = {
  getAllPenduduk,
  getPendudukById,
  createPenduduk,
  updatePenduduk,
  deletePenduduk,
  getPendudukStats,
};
