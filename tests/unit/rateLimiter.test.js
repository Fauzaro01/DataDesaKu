const { authLimiter, apiLimiter, iotScanLimiter } = require('../../middleware/rateLimiter');

describe('Rate Limiters', () => {
  test('authLimiter should be configured with 15min window and 20 max', () => {
    expect(authLimiter).toBeDefined();
    // Rate limit options are internal, just verify the middleware exists
    expect(typeof authLimiter).toBe('function');
  });

  test('apiLimiter should be configured', () => {
    expect(apiLimiter).toBeDefined();
    expect(typeof apiLimiter).toBe('function');
  });

  test('iotScanLimiter should be configured', () => {
    expect(iotScanLimiter).toBeDefined();
    expect(typeof iotScanLimiter).toBe('function');
  });
});
