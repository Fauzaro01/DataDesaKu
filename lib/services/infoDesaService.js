const prisma = require('../prisma');
const { NotFoundError, ValidationError } = require('../errors');

/**
 * Get info desa (first record)
 * @returns {Promise<object|null>} Info desa or null
 */
async function getInfoDesa() {
  return prisma.infoDesa.findFirst();
}

/**
 * Create or update info desa
 * @param {object} data - Info desa data
 * @returns {Promise<{infoDesa: object, action: string}>} Created or updated info desa
 */
async function upsertInfoDesa(data) {
  const {
    namaDesa,
    kecamatan,
    kabupaten,
    provinsi,
    kodePos,
    kepalaDesa,
    alamatKantor,
    noTelepon,
    email,
    website,
    deskripsi,
    luasWilayah,
    jumlahDusun,
  } = data;

  const existing = await prisma.infoDesa.findFirst();

  const recordData = {
    namaDesa,
    kecamatan,
    kabupaten,
    provinsi,
    kodePos: kodePos || null,
    kepalaDesa,
    alamatKantor,
    noTelepon: noTelepon || null,
    email: email || null,
    website: website || null,
    deskripsi: deskripsi || null,
    luasWilayah: luasWilayah || null,
    jumlahDusun: jumlahDusun ? parseInt(jumlahDusun) : null,
  };

  if (existing) {
    // Update if exists
    const updated = await prisma.infoDesa.update({
      where: { id: existing.id },
      data: recordData,
    });

    return { infoDesa: updated, action: 'UPDATE', recordId: existing.id };
  } else {
    // Create if not exists
    const created = await prisma.infoDesa.create({
      data: {
        ...recordData,
        desaId: data.desaId || 1,
      },
    });

    return { infoDesa: created, action: 'CREATE', recordId: created.id };
  }
}

module.exports = {
  getInfoDesa,
  upsertInfoDesa,
};
