const AppError = require('./AppError');
class AuthError extends AppError {
  constructor(message = 'Akses ditolak', statusCode = 401, code = 'AUTH_ERROR') {
    super(message, statusCode, code);
  }
}
module.exports = AuthError;
