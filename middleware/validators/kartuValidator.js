const { body, param } = require('express-validator');

const uidKartuValidation = [
  body('uidKartu')
    .trim()
    .notEmpty().withMessage('UID Kartu wajib diisi')
    .matches(/^[A-Fa-f0-9]{8,16}$/i).withMessage('Format UID Kartu tidak valid (8-16 karakter hex)'),
];

const assignKartuValidation = [
  body('uid_kartu')
    .trim()
    .notEmpty().withMessage('UID kartu wajib diisi')
    .matches(/^[A-Fa-f0-9]{8,16}$/i).withMessage('Format UID kartu tidak valid'),
  body('penduduk_id')
    .notEmpty().withMessage('ID penduduk wajib diisi')
    .isInt({ min: 1 }).withMessage('ID penduduk harus angka positif'),
];

const scanKartuValidation = [
  body('uid_kartu')
    .trim()
    .notEmpty().withMessage('UID kartu wajib diisi')
    .matches(/^[A-Fa-f0-9]{8,16}$/i).withMessage('Format UID kartu tidak valid'),
];

module.exports = { uidKartuValidation, assignKartuValidation, scanKartuValidation };
