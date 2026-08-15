const AppError = require('./AppError');
class NotFoundError extends AppError {
  constructor(message = 'Resource tidak ditemukan', code = 'NOT_FOUND') {
    super(message, 404, code);
  }
}
module.exports = NotFoundError;
