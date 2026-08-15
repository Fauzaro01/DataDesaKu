const {
  createAuthLimiter,
  createApiLimiter,
  createIoTLimiter,
  createUserLimiter,
  createApiKeyLimiter,
} = require('./redisRateLimiter');

// Redis-backed rate limiters
const authLimiter = createAuthLimiter();
const apiLimiter = createApiLimiter();
const iotScanLimiter = createIoTLimiter();
const userLimiter = createUserLimiter(100, 60000); // 100 requests per minute per user
const apiKeyLimiter = createApiKeyLimiter(1000, 60000); // 1000 requests per minute per API key

// Backward compatibility - export old limiters (they now use Redis internally)
module.exports = {
  authLimiter,
  apiLimiter,
  iotScanLimiter,
  userLimiter,
  apiKeyLimiter,
  // Legacy names
  auth: authLimiter,
  api: apiLimiter,
  iot: iotScanLimiter,
  user: userLimiter,
  apiKey: apiKeyLimiter,
};
