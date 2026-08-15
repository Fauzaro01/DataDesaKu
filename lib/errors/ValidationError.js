const AppError = require('./AppError');
class ValidationError extends AppError {
  constructor(message = 'Data tidak valid', code = 'VALIDATION_ERROR') {
    super(message, 400, code);
  }
}
module.exports = ValidationError;
