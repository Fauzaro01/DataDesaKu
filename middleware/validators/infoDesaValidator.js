const { body } = require('express-validator');

const infoDesaValidation = [
  body('namaDesa').trim().notEmpty().withMessage('Nama desa wajib diisi').escape(),
  body('kecamatan').trim().notEmpty().withMessage('Kecamatan wajib diisi').escape(),
  body('kabupaten').trim().notEmpty().withMessage('Kabupaten wajib diisi').escape(),
  body('provinsi').trim().notEmpty().withMessage('Provinsi wajib diisi').escape(),
  body('kepalaDesa').trim().notEmpty().withMessage('Kepala desa wajib diisi').escape(),
  body('alamatKantor').trim().notEmpty().withMessage('Alamat kantor wajib diisi'),
  body('kodePos').optional().trim(),
  body('noTelepon').optional().trim(),
  body('email').optional().trim().isEmail().withMessage('Format email tidak valid'),
  body('website').optional().trim().isURL().withMessage('Format website tidak valid'),
  body('deskripsi').optional().trim(),
  body('luasWilayah').optional().trim(),
  body('jumlahDusun').optional().isInt({ min: 0 }).withMessage('Jumlah dusun harus angka positif'),
];

module.exports = { infoDesaValidation };
