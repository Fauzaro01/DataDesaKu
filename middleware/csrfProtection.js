const { doubleCsrf } = require('csrf-csrf');
const cookieParser = require('cookie-parser');

const { generateCsrfToken: generateToken, doubleCsrfProtection } = doubleCsrf({
  getSecret: () => process.env.SESSION_SECRET || 'datadesaku-csrf-secret',
  cookieName: 'x-csrf-token',
  cookieOptions: {
    sameSite: 'lax',
    path: '/',
    secure: process.env.NODE_ENV === 'production',
    httpOnly: false, // needs to be readable by JS for AJAX
  },
  ignoredMethods: ['GET', 'HEAD', 'OPTIONS'],
  getSessionIdentifier: (req) => req.sessionID || req.ip,
  errorConfig: {
    statusCode: 403,
    message: 'CSRF token mismatch or missing',
  },
});

module.exports = { cookieParser, generateToken, doubleCsrfProtection };
