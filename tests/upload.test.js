/**
 * DataDesaKu - Upload Config Unit Tests
 */

const {
  UPLOAD_DIR,
  ALLOWED_EXTENSIONS,
  uploadPengajuanFoto,
  uploadPendudukFoto,
} = require("../lib/upload");

describe("Upload Configuration", () => {
  describe("Constants", () => {
    test("UPLOAD_DIR should point to public/img/upload/", () => {
      expect(UPLOAD_DIR).toBe("public/img/upload/");
    });

    test("ALLOWED_EXTENSIONS should include jpg, jpeg, png", () => {
      expect(ALLOWED_EXTENSIONS).toContain(".jpg");
      expect(ALLOWED_EXTENSIONS).toContain(".jpeg");
      expect(ALLOWED_EXTENSIONS).toContain(".png");
    });

    test("ALLOWED_EXTENSIONS should not include gif", () => {
      expect(ALLOWED_EXTENSIONS).not.toContain(".gif");
    });
  });

  describe("Multer Instances", () => {
    test("uploadPengajuanFoto should be a multer instance", () => {
      expect(uploadPengajuanFoto).toBeDefined();
      expect(typeof uploadPengajuanFoto.single).toBe("function");
    });

    test("uploadPendudukFoto should be a multer instance", () => {
      expect(uploadPendudukFoto).toBeDefined();
      expect(typeof uploadPendudukFoto.single).toBe("function");
    });
  });
});
