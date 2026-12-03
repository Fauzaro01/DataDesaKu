const { handlePrismaError, isPrismaError } = require('../../middleware/prismaErrorHandler');
const { NotFoundError, ValidationError, AppError } = require('../../lib/errors');

describe('Prisma Error Handler', () => {
  test('isPrismaError should identify Prisma errors', () => {
    expect(isPrismaError({ code: 'P2002' })).toBe(true);
    expect(isPrismaError({ code: 'P2025' })).toBe(true);
    expect(isPrismaError({ code: 'UNKNOWN' })).toBe(false);
    expect(isPrismaError({})).toBe(false);
    expect(isPrismaError(null)).toBe(false);
  });

  test('P2002 should map to ValidationError (duplicate)', () => {
    const err = { code: 'P2002', meta: { target: ['nik'] } };
    const result = handlePrismaError(err);
    expect(result).toBeInstanceOf(ValidationError);
    expect(result.message).toContain('nik');
  });

  test('P2025 should map to NotFoundError', () => {
    const err = { code: 'P2025', message: 'Record not found' };
    const result = handlePrismaError(err);
    expect(result).toBeInstanceOf(NotFoundError);
  });

  test('P2003 should map to ValidationError (foreign key)', () => {
    const err = { code: 'P2003', message: 'FK error' };
    const result = handlePrismaError(err);
    expect(result).toBeInstanceOf(ValidationError);
  });

  test('Unknown Prisma error should map to AppError', () => {
    const err = { code: 'P9999', message: 'Something weird' };
    const result = handlePrismaError(err);
    expect(result).toBeInstanceOf(AppError);
    expect(result.statusCode).toBe(500);
  });
});
