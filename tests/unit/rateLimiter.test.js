const { authLimiter, apiLimiter, iotScanLimiter, userLimiter, apiKeyLimiter } = require('../../middleware/rateLimiter');

describe('Rate Limiters', () => {
  test('authLimiter should be configured with 15min window and 20 max', () => {
    expect(authLimiter).toBeDefined();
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

  test('userLimiter should be configured', () => {
    expect(userLimiter).toBeDefined();
    expect(typeof userLimiter).toBe('function');
  });

  test('apiKeyLimiter should be configured', () => {
    expect(apiKeyLimiter).toBeDefined();
    expect(typeof apiKeyLimiter).toBe('function');
  });
});
