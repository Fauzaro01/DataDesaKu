const { AppError, AuthError } = require('../lib/errors');
const { isPrismaError, handlePrismaError } = require('./prismaErrorHandler');
const { logError } = require('../lib/logger');

const errorHandler = (err, req, res, next) => {
  // Convert Prisma errors to AppError
  if (isPrismaError(err)) {
    err = handlePrismaError(err);
  }

  // Convert multer errors
  if (err.name === 'MulterError') {
    if (err.code === 'LIMIT_FILE_SIZE') {
      err = new (require('../lib/errors').ValidationError)('Ukuran file terlalu besar. Maksimal 2MB', 'FILE_TOO_LARGE');
    } else {
      err = new (require('../lib/errors').ValidationError)(`Upload error: ${err.message}`, 'UPLOAD_ERROR');
    }
  }

  // Default to 500 if not operational error
  const statusCode = err.statusCode || 500;
  const code = err.code || 'INTERNAL_ERROR';
  const message = err.isOperational ? err.message : 'Terjadi kesalahan internal server';

  // Log error using structured logger
  logError(err, {
    code,
    statusCode,
    url: req.originalUrl,
    method: req.method,
    ip: req.ip,
    userId: req.user?.id,
    reqId: req.id,
  });

  // If request expects JSON (API), send JSON response
  if (req.accepts('json') && !req.accepts('html')) {
    return res.status(statusCode).json({
      success: false,
      message,
      code,
      ...(process.env.NODE_ENV !== 'production' && { stack: err.stack }),
    });
  }

  // Handle AuthError - redirect to login with flash
  if (err instanceof AuthError) {
    req.flash('error', message);
    return res.redirect('/auth/login');
  }

  // If request expects HTML, render error page or redirect with flash
  if (statusCode === 404) {
    return res.status(404).render('error/404', { title: '404 - Halaman Tidak Ditemukan' });
  }

  // For form submissions, use flash messages
  if (req.flash) {
    req.flash('error', message);
    return res.redirect('back');
  }

  // Fallback to 500 page
  res.status(statusCode).render('error/500', {
    title: `${statusCode} - Server Error`,
    error: process.env.NODE_ENV === 'production' ? {} : err,
  });
};

module.exports = errorHandler;
