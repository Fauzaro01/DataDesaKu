/**
 * DataDesaKu - Validation Utilities
 * Centralized validators to reduce code duplication
 */

// ============================================
// Constants
// ============================================
const SALT_ROUNDS = 12;
const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2MB
const SESSION_MAX_AGE = 24 * 60 * 60 * 1000; // 24 hours
const PAGINATION_LIMIT_ADMIN = 10;
const PAGINATION_LIMIT_PUBLIC = 12;
const CACHE_TTL = 300; // 5 minutes

// ============================================
// Enum Mappings (Prisma value → Display label)
// ============================================
const AGAMA_MAP = {
  ISLAM: "Islam",
  KRISTEN: "Kristen",
  KATOLIK: "Katolik",
  HINDU: "Hindu",
  BUDDHA: "Buddha",
  KONGHUCU: "Konghucu",
  LAINNYA: "Lainnya",
};

const STATUS_PERKAWINAN_MAP = {
  BELUM_MENIKAH: "Belum Menikah",
  MENIKAH: "Menikah",
  CERAI_HIDUP: "Cerai Hidup",
  CERAI_MATI: "Cerai Mati",
};

const JENIS_KELAMIN_MAP = {
  LAKI_LAKI: "Laki-laki",
  PEREMPUAN: "Perempuan",
};

// ============================================
// Validators
// ============================================

/**
 * Validate NIK (Nomor Induk Kependudukan)
 * Must be exactly 16 digits
 */
const isValidNIK = (nik) => /^\d{16}$/.test(nik);

/**
 * Validate UID Kartu (RFID/NFC)
 * Must be 8-16 hex characters
 */
const isValidUIDKartu = (uid) => /^[A-Fa-f0-9]{8,16}$/i.test(uid);

/**
 * Validate email format
 */
const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

/**
 * Validate required penduduk fields
 */
const validatePendudukFields = (data) => {
  const required = [
    "nik",
    "nama",
    "alamat",
    "tanggalLahir",
    "jenisKelamin",
    "agama",
    "statusPerkawinan",
    "pekerjaan",
    "tempatLahir",
  ];

  const missing = required.filter((field) => !data[field]);
  if (missing.length > 0) {
    return { valid: false, message: "Semua field wajib harus diisi" };
  }

  if (!isValidNIK(data.nik)) {
    return { valid: false, message: "NIK harus 16 digit angka" };
  }

  return { valid: true };
};

/**
 * Get display label for enum value
 */
const getEnumLabel = (enumMap, value) => enumMap[value] || value;

// ============================================
// Exports
// ============================================
module.exports = {
  // Constants
  SALT_ROUNDS,
  MAX_FILE_SIZE,
  SESSION_MAX_AGE,
  PAGINATION_LIMIT_ADMIN,
  PAGINATION_LIMIT_PUBLIC,
  CACHE_TTL,

  // Enum Maps
  AGAMA_MAP,
  STATUS_PERKAWINAN_MAP,
  JENIS_KELAMIN_MAP,

  // Validators
  isValidNIK,
  isValidUIDKartu,
  isValidEmail,
  validatePendudukFields,

  // Helpers
  getEnumLabel,
};
