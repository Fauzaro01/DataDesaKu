const prisma = require('../prisma');
const { NotFoundError, ValidationError } = require('../errors');

/**
 * Get all kartu data with summary
 * @returns {Promise<{summary: object, withCard: Array, withoutCard: Array}>}
 */
async function getAllKartuData() {
  const pendudukData = await prisma.penduduk.findMany({
    where: { deletedAt: null },
    select: {
      id: true,
      nama: true,
      nik: true,
      uidKartu: true,
      foto: true,
      createdAt: true,
      updatedAt: true,
    },
    orderBy: [{ uidKartu: { sort: 'desc', nulls: 'last' } }, { nama: 'asc' }],
  });

  const withCard = pendudukData.filter((p) => p.uidKartu);
  const withoutCard = pendudukData.filter((p) => !p.uidKartu);

  const result = {
    summary: {
      total: pendudukData.length,
      withCard: withCard.length,
      withoutCard: withoutCard.length,
      percentage:
        pendudukData.length > 0
          ? Math.round((withCard.length / pendudukData.length) * 100)
          : 0,
    },
    withCard,
    withoutCard,
  };

  return result;
}

/**
 * Assign kartu manually (admin form)
 * @param {number} pendudukId
 * @param {string} uidKartu - Raw UID input
 * @returns {Promise<object>} Updated penduduk
 */
async function assignKartuManual(pendudukId, uidKartu) {
  const trimmedUid = uidKartu.trim();

  // Validate input
  if (!trimmedUid) {
    throw new ValidationError('UID Kartu harus diisi');
  }

  // Validate UID format
  if (!/^[A-Fa-f0-9]{8,16}$/i.test(trimmedUid)) {
    throw new ValidationError(
      'Format UID Kartu tidak valid (gunakan 8-16 karakter hex)',
    );
  }

  const normalizedUid = trimmedUid.toUpperCase();

  // Check UID uniqueness (exclude soft-deleted)
  const existingCard = await prisma.penduduk.findFirst({
    where: { uidKartu: normalizedUid, deletedAt: null },
  });

  if (existingCard) {
    throw new ValidationError(
      `UID Kartu sudah digunakan oleh ${existingCard.nama}`,
    );
  }

  // Check penduduk exists (not soft-deleted)
  const penduduk = await prisma.penduduk.findFirst({
    where: { id: parseInt(pendudukId), deletedAt: null },
  });

  if (!penduduk) {
    throw new NotFoundError('Penduduk tidak ditemukan');
  }

  if (penduduk.uidKartu) {
    throw new ValidationError('Penduduk sudah memiliki kartu');
  }

  // Assign kartu
  const updatedPenduduk = await prisma.penduduk.update({
    where: { id: parseInt(pendudukId) },
    data: { uidKartu: normalizedUid },
  });

  return updatedPenduduk;
}

/**
 * Assign kartu via API
 * @param {string} uidKartu
 * @param {number} pendudukId
 * @param {object} cache - NodeCache instance to clear
 * @returns {Promise<object>} Updated penduduk
 */
async function assignKartuApi(uidKartu, pendudukId, cache) {
  // Check UID already assigned (exclude soft-deleted)
  const existingCard = await prisma.penduduk.findFirst({
    where: { uidKartu, deletedAt: null },
  });

  if (existingCard) {
    throw new ValidationError('UID kartu sudah terdaftar');
  }

  // Check penduduk exists and doesn't have card (not soft-deleted)
  const penduduk = await prisma.penduduk.findFirst({
    where: { id: parseInt(pendudukId), deletedAt: null },
  });

  if (!penduduk) {
    throw new NotFoundError('Penduduk tidak ditemukan');
  }

  if (penduduk.uidKartu) {
    throw new ValidationError('Penduduk sudah memiliki kartu');
  }

  // Assign card to penduduk
  const updatedPenduduk = await prisma.penduduk.update({
    where: { id: parseInt(pendudukId) },
    data: { uidKartu },
  });

  // Clear caches
  if (cache) {
    cache.del(`pending_card_${uidKartu}`);
    cache.del('all_kartu_data');
  }

  return updatedPenduduk;
}

/**
 * Unassign (remove) kartu from penduduk
 * @param {number} pendudukId
 * @param {object} [cache] - Optional NodeCache to clear
 * @returns {Promise<{penduduk: object, removedUid: string}>}
 */
async function unassignKartu(pendudukId, cache) {
  const penduduk = await prisma.penduduk.findFirst({
    where: { id: parseInt(pendudukId), deletedAt: null },
  });

  if (!penduduk) {
    throw new NotFoundError('Penduduk tidak ditemukan');
  }

  if (!penduduk.uidKartu) {
    throw new ValidationError('Penduduk tidak memiliki kartu');
  }

  const removedUid = penduduk.uidKartu;

  const updatedPenduduk = await prisma.penduduk.update({
    where: { id: parseInt(pendudukId) },
    data: { uidKartu: null },
  });

  // Clear cache if provided
  if (cache) {
    cache.del('all_kartu_data');
  }

  return { penduduk: updatedPenduduk, removedUid };
}

/**
 * Get kartu statistics
 * @param {object} [cache] - Optional NodeCache for pending count
 * @returns {Promise<object>} Stats
 */
async function getKartuStats(cache) {
  const totalPenduduk = await prisma.penduduk.count({ where: { deletedAt: null } });
  const pendudukWithCard = await prisma.penduduk.count({
    where: { uidKartu: { not: null }, deletedAt: null },
  });

  let pendingCount = 0;
  if (cache) {
    pendingCount = cache
      .keys()
      .filter((key) => key.startsWith('pending_card_')).length;
  }

  const stats = {
    total_penduduk: totalPenduduk,
    dengan_kartu: pendudukWithCard,
    tanpa_kartu: totalPenduduk - pendudukWithCard,
    pending_registration: pendingCount,
    percentage_covered:
      totalPenduduk > 0
        ? Math.round((pendudukWithCard / totalPenduduk) * 100)
        : 0,
  };

  return stats;
}

/**
 * Get pending cards from cache
 * @param {object} cache - NodeCache instance
 * @returns {Promise<Array>} Pending cards sorted by scan time
 */
async function getPendingCards(cache) {
  const cacheKeys = cache.keys();
  const pendingCards = [];

  for (const key of cacheKeys) {
    if (key.startsWith('pending_card_')) {
      const cardData = cache.get(key);
      if (cardData) {
        pendingCards.push(cardData);
      }
    }
  }

  // Sort by scan time (newest first)
  pendingCards.sort(
    (a, b) => new Date(b.scanned_at) - new Date(a.scanned_at),
  );

  return pendingCards;
}

/**
 * Process a kartu scan from IoT device
 * @param {string} uidKartu
 * @param {string} [deviceId]
 * @param {object} io - Socket.IO instance
 * @param {object} cache - NodeCache instance
 * @param {string} [timestamp]
 * @returns {Promise<{status: string, penduduk: object|null}>}
 */
async function processScan(uidKartu, deviceId, io, cache, timestamp) {
  // Check if UID already exists (exclude soft-deleted for registered check)
  const existingCard = await prisma.penduduk.findFirst({
    where: { uidKartu: uidKartu, deletedAt: null },
    select: {
      id: true,
      nama: true,
      nik: true,
      foto: true,
      tempatLahir: true,
      tanggalLahir: true,
      jenisKelamin: true,
      uidKartu: true,
    },
  });

  if (existingCard) {
    // Log scan activity
    console.log(
      `[KARTU SCAN] UID ${uidKartu} sudah terdaftar untuk ${existingCard.nama}`,
    );

    // Emit WebSocket events
    io.to('admin-scan').emit('card-scanned', {
      success: true,
      status: 'registered',
      uid_kartu: uidKartu,
      penduduk: existingCard,
      scanned_at: new Date().toISOString(),
      device_id: deviceId || 'unknown',
    });

    io.to('admin-kartu').emit('card-registered-scan', {
      uid_kartu: uidKartu,
      penduduk: existingCard,
      scanned_at: new Date().toISOString(),
    });

    return { status: 'registered', penduduk: existingCard };
  }

  // New card - cache and emit
  console.log(
    `[KARTU SCAN] UID baru terdeteksi: ${uidKartu} dari device: ${deviceId || 'unknown'}`,
  );

  // Store in temporary cache for admin to assign
  const tempData = {
    uid_kartu: uidKartu,
    device_id: deviceId || null,
    timestamp: timestamp || new Date().toISOString(),
    scanned_at: new Date().toISOString(),
  };

  // Cache with expiration (30 minutes)
  cache.set(`pending_card_${uidKartu}`, tempData, 1800);

  // Emit WebSocket events
  io.to('admin-scan').emit('card-scanned', {
    success: true,
    status: 'pending',
    uid_kartu: uidKartu,
    penduduk: null,
    scanned_at: new Date().toISOString(),
    device_id: deviceId || 'unknown',
  });

  io.to('admin-kartu').emit('card-pending-scan', {
    uid_kartu: uidKartu,
    scanned_at: new Date().toISOString(),
    device_id: deviceId || 'unknown',
  });

  return { status: 'pending', penduduk: null };
}

/**
 * Get penduduk with/without card for admin kartu page
 * @returns {Promise<{pendudukWithCard: Array, pendudukWithoutCard: Array, stats: object}>}
 */
async function getKartuPageData() {
  const pendudukWithCard = await prisma.penduduk.findMany({
    where: { uidKartu: { not: null }, deletedAt: null },
    select: {
      id: true,
      nama: true,
      nik: true,
      uidKartu: true,
      foto: true,
      createdAt: true,
      updatedAt: true,
    },
    orderBy: { updatedAt: 'desc' },
  });

  const pendudukWithoutCard = await prisma.penduduk.findMany({
    where: { uidKartu: null, deletedAt: null },
    select: {
      id: true,
      nama: true,
      nik: true,
      foto: true,
      createdAt: true,
    },
    orderBy: { nama: 'asc' },
  });

  const totalPenduduk = await prisma.penduduk.count({ where: { deletedAt: null } });
  const stats = {
    total: totalPenduduk,
    withCard: pendudukWithCard.length,
    withoutCard: pendudukWithoutCard.length,
    percentage:
      totalPenduduk > 0
        ? Math.round((pendudukWithCard.length / totalPenduduk) * 100)
        : 0,
  };

  return { pendudukWithCard, pendudukWithoutCard, stats };
}

module.exports = {
  getAllKartuData,
  assignKartuManual,
  assignKartuApi,
  unassignKartu,
  getKartuStats,
  getPendingCards,
  processScan,
  getKartuPageData,
};
