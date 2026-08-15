const { body } = require('express-validator');

const pengajuanValidation = [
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
    .notEmpty().withMessage('Alamat wajib diisi'),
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
    .notEmpty().withMessage('Agama wajib diisi'),
  body('statusPerkawinan')
    .notEmpty().withMessage('Status perkawinan wajib diisi'),
  body('pekerjaan')
    .trim()
    .notEmpty().withMessage('Pekerjaan wajib diisi')
    .escape(),
  body('noTelepon')
    .optional()
    .trim(),
  body('namaAyah')
    .optional()
    .trim()
    .escape(),
  body('namaIbu')
    .optional()
    .trim()
    .escape(),
];

module.exports = { pengajuanValidation };
