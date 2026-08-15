const pino = require('pino');
const path = require('path');
const fs = require('fs');

// Ensure logs directory exists
const logsDir = path.join(__dirname, '..', 'logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

// Pretty transport for development
const prettyTransport = pino.transport({
  target: 'pino-pretty',
  options: {
    colorize: true,
    translateTime: 'HH:MM:ss Z',
    ignore: 'pid,hostname',
    singleLine: false,
  },
});

// File transport for production
const fileTransport = pino.transport({
  target: 'pino/file',
  options: {
    destination: path.join(logsDir, 'app.log'),
    mkdir: true,
  },
});

// Error file transport
const errorFileTransport = pino.transport({
  target: 'pino/file',
  options: {
    destination: path.join(logsDir, 'error.log'),
    mkdir: true,
  },
});

const isProduction = process.env.NODE_ENV === 'production';

// Create logger instance
const logger = pino({
  level: isProduction ? 'info' : 'debug',
  formatters: {
    level: (label) => {
      return { level: label.toUpperCase() };
    },
  },
  timestamp: pino.stdTimeFunctions.isoTime,
  base: {
    service: 'datadesaku',
    environment: process.env.NODE_ENV || 'development',
  },
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'req.body.password',
      'req.body.confirmPassword',
      'req.body.currentPassword',
      'req.body.newPassword',
      'req.body.oldPassword',
      '*.password',
      '*.token',
      '*.secret',
      '*.apiKey',
    ],
    censor: '[REDACTED]',
  },
}, isProduction ? pino.multistream([
  { stream: fileTransport },
  { level: 'error', stream: errorFileTransport },
]) : prettyTransport);

// Child logger creator with context
const createChildLogger = (context) => {
  return logger.child(context);
};

// Request ID generator
const generateRequestId = () => {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
};

// Express middleware for request logging
const requestLogger = (req, res, next) => {
  const requestId = req.headers['x-request-id'] || generateRequestId();
  req.id = requestId;
  res.setHeader('X-Request-ID', requestId);

  const startTime = Date.now();
  const childLogger = logger.child({
    reqId: requestId,
    method: req.method,
    url: req.originalUrl || req.url,
    ip: req.ip,
    userAgent: req.get('user-agent'),
  });

  // Log request
  childLogger.info({
    type: 'request',
    query: req.query,
    params: req.params,
    // body is redacted by pino
  }, 'Incoming request');

  // Override res.json to log response
  const originalJson = res.json.bind(res);
  res.json = (data) => {
    const duration = Date.now() - startTime;
    childLogger.info({
      type: 'response',
      statusCode: res.statusCode,
      duration: `${duration}ms`,
    }, 'Request completed');
    return originalJson(data);
  };

  req.logger = childLogger;
  next();
};

// Error logger helper
const logError = (error, context = {}) => {
  logger.error({
    err: error,
    ...context,
  }, error.message || 'Unknown error');
};

// Activity logger for audit trails
const logActivity = (action, details = {}) => {
  logger.info({
    type: 'activity',
    action,
    ...details,
  }, `Activity: ${action}`);
};

// Performance logger
const logPerformance = (operation, duration, details = {}) => {
  const level = duration > 1000 ? 'warn' : duration > 500 ? 'info' : 'debug';
  logger[level]({
    type: 'performance',
    operation,
    duration: `${duration}ms`,
    ...details,
  }, `Performance: ${operation} took ${duration}ms`);
};

// Database query logger (for slow queries)
const logSlowQuery = (query, duration, params = {}) => {
  if (duration > 1000) {
    logger.warn({
      type: 'slow_query',
      query: query.substring(0, 500),
      duration: `${duration}ms`,
      params: JSON.stringify(params).substring(0, 200),
    }, `Slow query detected: ${duration}ms`);
  }
};

module.exports = {
  logger,
  createChildLogger,
  requestLogger,
  logError,
  logActivity,
  logPerformance,
  logSlowQuery,
  generateRequestId,
};