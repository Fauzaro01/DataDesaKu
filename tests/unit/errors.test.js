const { AppError, NotFoundError, ValidationError, AuthError } = require('../../lib/errors');

describe('Custom Error Classes', () => {
  test('AppError should have correct properties', () => {
    const err = new AppError('Test error', 500, 'TEST_CODE');
    expect(err.message).toBe('Test error');
    expect(err.statusCode).toBe(500);
    expect(err.code).toBe('TEST_CODE');
    expect(err.isOperational).toBe(true);
    expect(err).toBeInstanceOf(Error);
    expect(err).toBeInstanceOf(AppError);
  });

  test('NotFoundError should default to 404', () => {
    const err = new NotFoundError();
    expect(err.statusCode).toBe(404);
    expect(err.message).toBe('Resource tidak ditemukan');
    expect(err.code).toBe('NOT_FOUND');
  });

  test('NotFoundError should accept custom message', () => {
    const err = new NotFoundError('Penduduk not found');
    expect(err.message).toBe('Penduduk not found');
    expect(err.statusCode).toBe(404);
  });

  test('ValidationError should default to 400', () => {
    const err = new ValidationError();
    expect(err.statusCode).toBe(400);
    expect(err.message).toBe('Data tidak valid');
    expect(err.code).toBe('VALIDATION_ERROR');
  });

  test('AuthError should default to 401', () => {
    const err = new AuthError();
    expect(err.statusCode).toBe(401);
    expect(err.message).toBe('Akses ditolak');
    expect(err.code).toBe('AUTH_ERROR');
  });

  test('AuthError should accept 403', () => {
    const err = new AuthError('Forbidden', 403, 'FORBIDDEN');
    expect(err.statusCode).toBe(403);
    expect(err.message).toBe('Forbidden');
  });
});
