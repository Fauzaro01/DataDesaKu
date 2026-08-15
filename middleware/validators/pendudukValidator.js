const { body } = require('express-validator');

const pendudukValidation = [
  body('nik')
    .trim()
    .notEmpty().withMessage('NIK wajib diisi')
    .matches(/^\d{16}$/).withMessage('NIK harus 16 digit angka'),
  body('nama')
    .trim()
    .notEmpty().withMessage('Nama wajib diisi')
    .isLength({ max: 100 }).withMessage('Nama maksimal 100 karakter')
    .escape(),
  body('alamat')
    .trim()
    .notEmpty().withMessage('Alamat wajib diisi')
    .isLength({ max: 500 }).withMessage('Alamat maksimal 500 karakter'),
  body('tempatLahir')
    .trim()
    .notEmpty().withMessage('Tempat lahir wajib diisi')
    .escape(),
  body('tanggalLahir')
    .notEmpty().withMessage('Tanggal lahir wajib diisi')
    .isISO8601().withMessage('Format tanggal lahir tidak valid'),
  body('jenisKelamin')
    .notEmpty().withMessage('Jenis kelamin wajib diisi')
    .isIn(['LAKI_LAKI', 'PEREMPUAN']).withMessage('Jenis kelamin tidak valid'),
  body('agama')
    .notEmpty().withMessage('Agama wajib diisi')
    .isIn(['ISLAM', 'KRISTEN', 'KATOLIK', 'HINDU', 'BUDDHA', 'KONGHUCU', 'Islam', 'Kristen', 'Katolik', 'Hindu', 'Buddha', 'Konghucu']).withMessage('Agama tidak valid'),
  body('statusPerkawinan')
    .notEmpty().withMessage('Status perkawinan wajib diisi')
    .isIn(['BELUM_MENIKAH', 'MENIKAH', 'CERAI_HIDUP', 'CERAI_MATI', 'Belum Kawin', 'Kawin', 'Cerai Hidup', 'Cerai Mati']).withMessage('Status perkawinan tidak valid'),
  body('pekerjaan')
    .trim()
    .notEmpty().withMessage('Pekerjaan wajib diisi')
    .isLength({ max: 100 }).withMessage('Pekerjaan maksimal 100 karakter')
    .escape(),
  body('noTelepon')
    .optional()
    .trim()
    .isMobilePhone('id-ID').withMessage('Format nomor telepon tidak valid'),
  body('namaAyah')
    .optional()
    .trim()
    .isLength({ max: 100 }).withMessage('Nama ayah maksimal 100 karakter')
    .escape(),
  body('namaIbu')
    .optional()
    .trim()
    .isLength({ max: 100 }).withMessage('Nama ibu maksimal 100 karakter')
    .escape(),
  body('uidKartu')
    .optional()
    .trim()
    .matches(/^[A-Fa-f0-9]{8,16}$/i).withMessage('Format UID Kartu tidak valid (8-16 karakter hex)'),
];

module.exports = { pendudukValidation };
