const Redis = require('ioredis');
const { logError } = require('../lib/logger');

// Redis client singleton
let redisClient = null;

const getRedisClient = () => {
  if (!redisClient) {
    const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
    redisClient = new Redis(redisUrl, {
      maxRetriesPerRequest: 3,
      retryStrategy: (times) => {
        if (times > 3) {
          return null; // Stop retrying
        }
        return Math.min(times * 200, 2000);
      },
      lazyConnect: true,
    });

    redisClient.on('error', (err) => {
      logError(err, { context: 'Redis connection error' });
    });

    redisClient.on('connect', () => {
      console.log('[Redis] Connected');
    });

    redisClient.on('ready', () => {
      console.log('[Redis] Ready');
    });
  }
  return redisClient;
};

/**
 * Redis-backed rate limiter with sliding window
 * @param {Object} options
 * @param {string} options.keyPrefix - Prefix for Redis keys
 * @param {number} options.windowMs - Time window in milliseconds
 * @param {number} options.maxRequests - Max requests per window
 * @param {Function} options.keyGenerator - Function to generate key from req
 * @param {Function} options.skip - Function to skip rate limiting
 * @param {Object} options.message - Custom error message
 * @param {Function} options.handler - Custom handler for rate limit exceeded
 */
const createRedisRateLimiter = ({
  keyPrefix = 'ratelimit',
  windowMs = 60000, // 1 minute
  maxRequests = 60,
  keyGenerator = (req) => req.ip,
  skip = () => false,
  message = {
    success: false,
    message: 'Terlalu banyak request. Silakan coba lagi nanti.',
    code: 'RATE_LIMIT_EXCEEDED',
  },
  handler = null,
} = {}) => {
  const redis = getRedisClient();

  const limiter = async (req, res, next) => {
    try {
      // Check if should skip
      if (skip(req)) {
        return next();
      }

      // Generate key
      const identifier = keyGenerator(req);
      const key = `${keyPrefix}:${identifier}`;
      const windowSec = Math.ceil(windowMs / 1000);

      // Use sliding window with Redis
      const now = Date.now();
      const windowStart = now - windowMs;

      // Pipeline for atomic operations
      const pipeline = redis.pipeline();
      
      // Remove expired entries
      pipeline.zremrangebyscore(key, 0, windowStart);
      
      // Count current requests
      pipeline.zcard(key);
      
      // Add current request
      pipeline.zadd(key, now, `${now}-${Math.random()}`);
      
      // Set expiry
      pipeline.expire(key, windowSec + 1);
      
      const results = await pipeline.exec();
      
      const currentCount = results[1][1]; // zcard result
      
      if (currentCount >= maxRequests) {
        // Get TTL for retry-after header
        const ttl = await redis.ttl(key);
        
        // Set rate limit headers
        res.set({
          'X-RateLimit-Limit': maxRequests,
          'X-RateLimit-Remaining': 0,
          'X-RateLimit-Reset': Math.ceil(Date.now() / 1000) + (ttl > 0 ? ttl : windowSec),
          'Retry-After': ttl > 0 ? ttl : windowSec,
        });

        if (handler) {
          return handler(req, res, next);
        }

        // Default response
        const acceptsJson = req.accepts('json');
        const acceptsHtml = req.accepts('html');
        
        if (acceptsJson && !acceptsHtml) {
          return res.status(429).json({
            ...message,
            retryAfter: ttl > 0 ? ttl : windowSec,
          });
        }
        
        if (req.flash) {
          req.flash('error', message.message);
          return res.redirect('back');
        }
        
        return res.status(429).render('error/429', {
          title: '429 - Terlalu Banyak Request',
          message: message.message,
          retryAfter: ttl > 0 ? ttl : windowSec,
        });
      }

      // Set rate limit headers for successful requests
      res.set({
        'X-RateLimit-Limit': maxRequests,
        'X-RateLimit-Remaining': maxRequests - currentCount - 1,
        'X-RateLimit-Reset': Math.ceil(Date.now() / 1000) + windowSec,
      });

      next();
    } catch (err) {
      // If Redis fails, fail open (allow request) but log error
      logError(err, { context: 'Rate limiter error, failing open' });
      next();
    }
  };

  return limiter;
};

// Pre-configured limiters
const createAuthLimiter = () => createRedisRateLimiter({
  keyPrefix: 'ratelimit:auth',
  windowMs: 15 * 60 * 1000, // 15 minutes
  maxRequests: 20,
  keyGenerator: (req) => `auth:${req.ip}`,
  message: {
    success: false,
    message: 'Terlalu banyak percobaan login. Silakan coba lagi setelah 15 menit.',
    code: 'AUTH_RATE_LIMIT_EXCEEDED',
  },
  handler: (req, res) => {
    if (req.accepts('json') && !req.accepts('html')) {
      return res.status(429).json({
        success: false,
        message: 'Terlalu banyak percobaan login. Silakan coba lagi setelah 15 menit.',
        code: 'AUTH_RATE_LIMIT_EXCEEDED',
        retryAfter: 900,
      });
    }
    if (req.flash) {
      req.flash('error', 'Terlalu banyak percobaan. Silakan coba lagi setelah 15 menit.');
      return res.redirect('back');
    }
    res.status(429).render('error/429', {
      title: '429 - Terlalu Banyak Percobaan',
      message: 'Terlalu banyak percobaan login. Silakan coba lagi setelah 15 menit.',
      retryAfter: 900,
    });
  },
});

const createApiLimiter = () => createRedisRateLimiter({
  keyPrefix: 'ratelimit:api',
  windowMs: 60 * 1000, // 1 minute
  maxRequests: 60,
  keyGenerator: (req) => `api:${req.ip}`,
  message: {
    success: false,
    message: 'Terlalu banyak request. Silakan coba lagi setelah 1 menit.',
    code: 'API_RATE_LIMIT_EXCEEDED',
  },
});

const createIoTLimiter = () => createRedisRateLimiter({
  keyPrefix: 'ratelimit:iot',
  windowMs: 60 * 1000, // 1 minute
  maxRequests: 120,
  keyGenerator: (req) => `iot:${req.ip}`,
  message: {
    success: false,
    message: 'Rate limit exceeded for IoT device.',
    code: 'IOT_RATE_LIMIT_EXCEEDED',
  },
});

const createUserLimiter = (maxRequests = 100, windowMs = 60000) => createRedisRateLimiter({
  keyPrefix: 'ratelimit:user',
  windowMs,
  maxRequests,
  keyGenerator: (req) => `user:${req.user?.id || req.ip}`,
  skip: (req) => !req.user, // Skip if not authenticated
  message: {
    success: false,
    message: 'Terlalu banyak request. Silakan coba lagi nanti.',
    code: 'USER_RATE_LIMIT_EXCEEDED',
  },
});

const createApiKeyLimiter = (maxRequests = 1000, windowMs = 60000) => createRedisRateLimiter({
  keyPrefix: 'ratelimit:apikey',
  windowMs,
  maxRequests,
  keyGenerator: (req) => `apikey:${req.headers['x-api-key'] || req.query.api_key || req.ip}`,
  message: {
    success: false,
    message: 'API Key rate limit exceeded.',
    code: 'API_KEY_RATE_LIMIT_EXCEEDED',
  },
});

// Graceful shutdown for Redis
const closeRedis = async () => {
  if (redisClient) {
    await redisClient.quit();
    redisClient = null;
    console.log('[Redis] Connection closed');
  }
};

module.exports = {
  getRedisClient,
  createRedisRateLimiter,
  createAuthLimiter,
  createApiLimiter,
  createIoTLimiter,
  createUserLimiter,
  createApiKeyLimiter,
  closeRedis,
};