/**
 * DataDesaKu - Validator Unit Tests
 */

const {
  isValidNIK,
  isValidUIDKartu,
  isValidEmail,
  validatePendudukFields,
  getEnumLabel,
  AGAMA_MAP,
  STATUS_PERKAWINAN_MAP,
  SALT_ROUNDS,
  MAX_FILE_SIZE,
} = require("../lib/validators");

describe("Validators", () => {
  // ============================================
  // NIK Validation
  // ============================================
  describe("isValidNIK", () => {
    test("should return true for valid 16-digit NIK", () => {
      expect(isValidNIK("3201010101990001")).toBe(true);
    });

    test("should return false for NIK less than 16 digits", () => {
      expect(isValidNIK("320101010199000")).toBe(false);
    });

    test("should return false for NIK more than 16 digits", () => {
      expect(isValidNIK("32010101019900011")).toBe(false);
    });

    test("should return false for NIK with letters", () => {
      expect(isValidNIK("320101010199000A")).toBe(false);
    });

    test("should return false for empty string", () => {
      expect(isValidNIK("")).toBe(false);
    });

    test("should return false for NIK with spaces", () => {
      expect(isValidNIK("3201 0101 0199 0001")).toBe(false);
    });
  });

  // ============================================
  // UID Kartu Validation
  // ============================================
  describe("isValidUIDKartu", () => {
    test("should return true for valid 8-char hex UID", () => {
      expect(isValidUIDKartu("A1B2C3D4")).toBe(true);
    });

    test("should return true for valid 16-char hex UID", () => {
      expect(isValidUIDKartu("A1B2C3D4E5F60789")).toBe(true);
    });

    test("should return false for UID less than 8 chars", () => {
      expect(isValidUIDKartu("A1B2C3")).toBe(false);
    });

    test("should return false for UID more than 16 chars", () => {
      expect(isValidUIDKartu("A1B2C3D4E5F6078912")).toBe(false);
    });

    test("should return false for non-hex characters", () => {
      expect(isValidUIDKartu("G1H2I3J4")).toBe(false);
    });

    test("should return true for lowercase hex", () => {
      expect(isValidUIDKartu("a1b2c3d4")).toBe(true);
    });
  });

  // ============================================
  // Email Validation
  // ============================================
  describe("isValidEmail", () => {
    test("should return true for valid email", () => {
      expect(isValidEmail("user@example.com")).toBe(true);
    });

    test("should return false for email without @", () => {
      expect(isValidEmail("userexample.com")).toBe(false);
    });

    test("should return false for email without domain", () => {
      expect(isValidEmail("user@")).toBe(false);
    });

    test("should return false for empty string", () => {
      expect(isValidEmail("")).toBe(false);
    });

    test("should return true for email with subdomain", () => {
      expect(isValidEmail("user@mail.example.co.id")).toBe(true);
    });
  });

  // ============================================
  // Penduduk Field Validation
  // ============================================
  describe("validatePendudukFields", () => {
    const validData = {
      nik: "3201010101990001",
      nama: "John Doe",
      alamat: "Jl. Contoh No. 1",
      tanggalLahir: "1990-01-01",
      jenisKelamin: "LAKI_LAKI",
      agama: "ISLAM",
      statusPerkawinan: "BELUM_MENIKAH",
      pekerjaan: "Wiraswasta",
      tempatLahir: "Jakarta",
    };

    test("should return valid for complete data", () => {
      const result = validatePendudukFields(validData);
      expect(result.valid).toBe(true);
    });

    test("should return invalid when NIK is missing", () => {
      const { nik, ...data } = validData;
      const result = validatePendudukFields(data);
      expect(result.valid).toBe(false);
    });

    test("should return invalid when nama is missing", () => {
      const { nama, ...data } = validData;
      const result = validatePendudukFields(data);
      expect(result.valid).toBe(false);
    });

    test("should return invalid when NIK is not 16 digits", () => {
      const result = validatePendudukFields({ ...validData, nik: "123" });
      expect(result.valid).toBe(false);
      expect(result.message).toBe("NIK harus 16 digit angka");
    });
  });

  // ============================================
  // Enum Label Mapping
  // ============================================
  describe("getEnumLabel", () => {
    test("should return correct label for ISLAM", () => {
      expect(getEnumLabel(AGAMA_MAP, "ISLAM")).toBe("Islam");
    });

    test("should return correct label for MENIKAH", () => {
      expect(getEnumLabel(STATUS_PERKAWINAN_MAP, "MENIKAH")).toBe("Menikah");
    });

    test("should return raw value for unknown enum", () => {
      expect(getEnumLabel(AGAMA_MAP, "UNKNOWN")).toBe("UNKNOWN");
    });
  });

  // ============================================
  // Constants
  // ============================================
  describe("Constants", () => {
    test("SALT_ROUNDS should be 12", () => {
      expect(SALT_ROUNDS).toBe(12);
    });

    test("MAX_FILE_SIZE should be 2MB", () => {
      expect(MAX_FILE_SIZE).toBe(2 * 1024 * 1024);
    });
  });
});
