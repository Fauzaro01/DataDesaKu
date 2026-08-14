/**
 * DataDesaKu - Penduduk Service
 * Business logic for penduduk (resident) management
 */

const prisma = require("../prisma");
const { isValidNIK, isValidUIDKartu } = require("../validators");

class PendudukService {
  /**
   * Get paginated penduduk list
   */
  async getList({ search, page = 1, limit = 10 }) {
    const offset = (page - 1) * limit;

    const where = search
      ? {
          OR: [
            { nama: { contains: search } },
            { nik: { contains: search } },
            { alamat: { contains: search } },
          ],
        }
      : {};

    const [penduduk, total] = await Promise.all([
      prisma.penduduk.findMany({
        where,
        include: {
          user: { select: { nama: true, email: true } },
        },
        orderBy: { createdAt: "desc" },
        skip: offset,
        take: limit,
      }),
      prisma.penduduk.count({ where }),
    ]);

    return {
      penduduk,
      total,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
    };
  }

  /**
   * Get penduduk by ID
   */
  async getById(id) {
    return prisma.penduduk.findUnique({
      where: { id: parseInt(id, 10) },
      include: {
        user: { select: { nama: true, email: true, createdAt: true } },
      },
    });
  }

  /**
   * Create new penduduk
   */
  async create(data) {
    // Validate NIK
    if (!isValidNIK(data.nik)) {
      throw new Error("NIK harus 16 digit angka");
    }

    // Check NIK duplicate
    const existingNIK = await prisma.penduduk.findUnique({
      where: { nik: data.nik },
    });
    if (existingNIK) {
      throw new Error("NIK sudah terdaftar");
    }

    // Check UID duplicate
    if (data.uidKartu) {
      const existingUID = await prisma.penduduk.findUnique({
        where: { uidKartu: data.uidKartu },
      });
      if (existingUID) {
        throw new Error("UID Kartu sudah digunakan");
      }
    }

    return prisma.penduduk.create({ data });
  }

  /**
   * Update penduduk
   */
  async update(id, data, newFoto) {
    const existing = await prisma.penduduk.findUnique({
      where: { id: parseInt(id, 10) },
    });

    if (!existing) {
      throw new Error("Data penduduk tidak ditemukan");
    }

    // Validate NIK
    if (!isValidNIK(data.nik)) {
      throw new Error("NIK harus 16 digit angka");
    }

    // Check NIK duplicate (except self)
    if (data.nik !== existing.nik) {
      const duplicateNIK = await prisma.penduduk.findUnique({
        where: { nik: data.nik },
      });
      if (duplicateNIK) {
        throw new Error("NIK sudah digunakan oleh penduduk lain");
      }
    }

    // Check UID duplicate (except self)
    if (data.uidKartu && data.uidKartu !== existing.uidKartu) {
      const duplicateUID = await prisma.penduduk.findUnique({
        where: { uidKartu: data.uidKartu },
      });
      if (duplicateUID) {
        throw new Error("UID Kartu sudah digunakan oleh penduduk lain");
      }
    }

    const updateData = {
      nik: data.nik,
      nama: data.nama,
      alamat: data.alamat,
      agama: data.agama,
      tanggalLahir: new Date(data.tanggalLahir),
      jenisKelamin: data.jenisKelamin,
      pekerjaan: data.pekerjaan,
      statusPerkawinan: data.statusPerkawinan,
      tempatLahir: data.tempatLahir,
      noTelepon: data.noTelepon || null,
      namaAyah: data.namaAyah || null,
      namaIbu: data.namaIbu || null,
      uidKartu: data.uidKartu || null,
    };

    if (newFoto) {
      updateData.foto = newFoto;
    }

    return prisma.penduduk.update({
      where: { id: parseInt(id, 10) },
      data: updateData,
    });
  }

  /**
   * Delete penduduk
   */
  async delete(id) {
    const penduduk = await prisma.penduduk.findUnique({
      where: { id: parseInt(id, 10) },
    });

    if (!penduduk) {
      throw new Error("Data penduduk tidak ditemukan");
    }

    await prisma.penduduk.delete({
      where: { id: parseInt(id, 10) },
    });

    return penduduk;
  }

  /**
   * Assign UID kartu to penduduk
   */
  async assignKartu(pendudukId, uidKartu) {
    if (!uidKartu || uidKartu.trim() === "") {
      throw new Error("UID Kartu harus diisi");
    }

    if (!isValidUIDKartu(uidKartu.trim())) {
      throw new Error(
        "Format UID Kartu tidak valid (gunakan 8-16 karakter hex)",
      );
    }

    const normalizedUID = uidKartu.trim().toUpperCase();

    // Check duplicate
    const existingCard = await prisma.penduduk.findFirst({
      where: { uidKartu: normalizedUID },
    });
    if (existingCard) {
      throw new Error(`UID Kartu sudah digunakan oleh ${existingCard.nama}`);
    }

    // Check penduduk exists and doesn't have card
    const penduduk = await prisma.penduduk.findUnique({
      where: { id: parseInt(pendudukId, 10) },
    });
    if (!penduduk) {
      throw new Error("Penduduk tidak ditemukan");
    }
    if (penduduk.uidKartu) {
      throw new Error("Penduduk sudah memiliki kartu");
    }

    await prisma.penduduk.update({
      where: { id: parseInt(pendudukId, 10) },
      data: { uidKartu: normalizedUID },
    });

    return penduduk;
  }

  /**
   * Remove kartu from penduduk
   */
  async removeKartu(pendudukId) {
    const penduduk = await prisma.penduduk.findUnique({
      where: { id: parseInt(pendudukId, 10) },
    });

    if (!penduduk) {
      throw new Error("Penduduk tidak ditemukan");
    }
    if (!penduduk.uidKartu) {
      throw new Error("Penduduk tidak memiliki kartu");
    }

    await prisma.penduduk.update({
      where: { id: parseInt(pendudukId, 10) },
      data: { uidKartu: null },
    });

    return penduduk;
  }
}

module.exports = new PendudukService();
