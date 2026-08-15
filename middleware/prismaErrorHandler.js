const { NotFoundError, ValidationError, AppError } = require('../lib/errors');

const handlePrismaError = (err) => {
  switch (err.code) {
    case 'P2002':
      // Unique constraint violation
      const field = err.meta?.target?.join(', ') || 'field';
      return new ValidationError(`Data duplikat: ${field} sudah terdaftar`, 'DUPLICATE_ENTRY');
    case 'P2025':
      // Record not found
      return new NotFoundError('Data tidak ditemukan', 'RECORD_NOT_FOUND');
    case 'P2003':
      // Foreign key constraint failure
      return new ValidationError('Data referensi tidak valid', 'FOREIGN_KEY_ERROR');
    case 'P2014':
      // Required relation violation
      return new ValidationError('Relasi yang diperlukan tidak ditemukan', 'REQUIRED_RELATION_ERROR');
    case 'P2011':
      // Null constraint violation
      const nullField = err.meta?.target?.join(', ') || 'field';
      return new ValidationError(`Field wajib tidak boleh kosong: ${nullField}`, 'NULL_CONSTRAINT_ERROR');
    default:
      return new AppError(`Database error: ${err.message}`, 500, 'DATABASE_ERROR');
  }
};

const isPrismaError = (err) => {
  return !!(err && err.code && typeof err.code === 'string' && err.code.startsWith('P'));
};

module.exports = { handlePrismaError, isPrismaError };
