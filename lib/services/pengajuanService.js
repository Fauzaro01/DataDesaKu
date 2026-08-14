/**
 * DataDesaKu - Pengajuan Service
 * Business logic for pengajuan (submission) workflow
 */

const prisma = require("../prisma");
const { isValidNIK, validatePendudukFields } = require("../validators");

class PengajuanService {
  /**
   * Check if user can submit a pengajuan
   * Returns { canSubmit, reason, existingPengajuan, existingPenduduk }
   */
  async checkEligibility(userId) {
    // Check if user already is a penduduk
    const existingPenduduk = await prisma.penduduk.findFirst({
      where: { userId },
    });

    if (existingPenduduk) {
      return {
        canSubmit: false,
        reason: "Anda sudah terdaftar sebagai penduduk",
        existingPenduduk,
      };
    }

    // Check latest pengajuan
    const latestPengajuan = await prisma.pengajuanPenduduk.findFirst({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });

    if (latestPengajuan) {
      if (latestPengajuan.status === "PENDING") {
        return {
          canSubmit: false,
          reason: "Anda sudah memiliki pengajuan yang sedang diproses",
          existingPengajuan: latestPengajuan,
        };
      }
      if (latestPengajuan.status === "DISETUJUI") {
        return {
          canSubmit: false,
          reason: "Pengajuan Anda sudah disetujui",
          existingPengajuan: latestPengajuan,
        };
      }
    }

    return {
      canSubmit: true,
      pengajuanDitolak:
        latestPengajuan?.status === "DITOLAK" ? latestPengajuan : null,
    };
  }

  /**
   * Validate NIK uniqueness
   */
  async validateNIK(nik, userId) {
    if (!isValidNIK(nik)) {
      return { valid: false, message: "NIK harus 16 digit angka" };
    }

    // Check pengajuan (exclude own rejected ones)
    const existingNIK = await prisma.pengajuanPenduduk.findFirst({
      where: {
        nik,
        NOT: { AND: [{ userId }, { status: "DITOLAK" }] },
      },
    });

    const existingNIKPenduduk = await prisma.penduduk.findFirst({
      where: { nik },
    });

    if (existingNIK || existingNIKPenduduk) {
      return { valid: false, message: "NIK sudah terdaftar dalam sistem" };
    }

    return { valid: true };
  }

  /**
   * Calculate age from birth date
   */
  calculateAge(birthDate) {
    const birth = new Date(birthDate);
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();

    if (
      monthDiff < 0 ||
      (monthDiff === 0 && today.getDate() < birth.getDate())
    ) {
      age--;
    }

    return age;
  }

  /**
   * Create a new pengajuan
   */
  async createPengajuan(userId, data, fotoFilename) {
    const pengajuan = await prisma.pengajuanPenduduk.create({
      data: {
        nik: data.nik,
        nama: data.nama,
        alamat: data.alamat,
        umur: this.calculateAge(data.tanggalLahir),
        agama: data.agama,
        tanggalLahir: new Date(data.tanggalLahir),
        jenisKelamin: data.jenisKelamin,
        pekerjaan: data.pekerjaan,
        statusPerkawinan: data.statusPerkawinan,
        tempatLahir: data.tempatLahir,
        noTelepon: data.noTelepon || null,
        namaAyah: data.namaAyah || null,
        namaIbu: data.namaIbu || null,
        foto: fotoFilename,
        userId,
        status: "PENDING",
      },
    });

    return pengajuan;
  }

  /**
   * Approve pengajuan and create penduduk record
   * Uses transaction for data integrity
   */
  async approvePengajuan(pengajuanId, adminId) {
    const pengajuan = await prisma.pengajuanPenduduk.findUnique({
      where: { id: pengajuanId },
      include: { user: true },
    });

    if (!pengajuan) {
      throw new Error("Pengajuan tidak ditemukan");
    }

    if (pengajuan.status !== "PENDING") {
      throw new Error("Pengajuan sudah diproses sebelumnya");
    }

    // Check NIK not already in penduduk
    const existingPenduduk = await prisma.penduduk.findUnique({
      where: { nik: pengajuan.nik },
    });

    if (existingPenduduk) {
      throw new Error("NIK sudah terdaftar sebagai penduduk");
    }

    // Transaction: update pengajuan + create penduduk
    const result = await prisma.$transaction(async (tx) => {
      const updatedPengajuan = await tx.pengajuanPenduduk.update({
        where: { id: pengajuanId },
        data: {
          status: "DISETUJUI",
          approvedAt: new Date(),
          approvedById: adminId,
        },
      });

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
        },
      });

      return { updatedPengajuan, newPenduduk };
    });

    return { pengajuan, result };
  }

  /**
   * Reject pengajuan
   */
  async rejectPengajuan(pengajuanId, adminId, catatan) {
    const pengajuan = await prisma.pengajuanPenduduk.findUnique({
      where: { id: pengajuanId },
    });

    if (!pengajuan) {
      throw new Error("Pengajuan tidak ditemukan");
    }

    if (pengajuan.status !== "PENDING") {
      throw new Error("Pengajuan sudah diproses sebelumnya");
    }

    await prisma.pengajuanPenduduk.update({
      where: { id: pengajuanId },
      data: {
        status: "DITOLAK",
        approvedAt: new Date(),
        approvedById: adminId,
        catatanAdmin: catatan || null,
      },
    });

    return pengajuan;
  }

  /**
   * Get pengajuan stats (single groupBy query)
   */
  async getStats() {
    const stats = await prisma.pengajuanPenduduk.groupBy({
      by: ["status"],
      _count: { status: true },
    });

    return {
      pending:
        stats.find((s) => s.status === "PENDING")?._count.status || 0,
      disetujui:
        stats.find((s) => s.status === "DISETUJUI")?._count.status || 0,
      ditolak:
        stats.find((s) => s.status === "DITOLAK")?._count.status || 0,
    };
  }

  /**
   * Delete rejected pengajuan for a user
   */
  async deleteRejected(userId) {
    const pengajuan = await prisma.pengajuanPenduduk.findFirst({
      where: { userId, status: "DITOLAK" },
    });

    if (!pengajuan) {
      throw new Error("Tidak ada pengajuan yang dapat dihapus");
    }

    await prisma.pengajuanPenduduk.delete({
      where: { id: pengajuan.id },
    });

    return pengajuan;
  }
}

module.exports = new PengajuanService();
