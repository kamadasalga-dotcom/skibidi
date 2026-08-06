import rateLimit from 'express-rate-limit';
import logger from '../utils/logger.js';

/**
 * Rate limiter middleware
 * Prevents abuse by limiting requests per IP
 */
const rateLimiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW || 15) * 60 * 1000, // 15 minutes default
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || 100), // 100 requests per window
  message: {
    success: false,
    message: 'Too many requests from this IP, please try again later'
  },
  standardHeaders: true, // Return rate limit info in headers
  legacyHeaders: false,
  // Skip successful requests in count (optional)
  skipSuccessfulRequests: false,
  // Skip failed requests in count (optional)
  skipFailedRequests: false,
  // Key generator (use IP by default)
  keyGenerator: (req) => {
    return req.ip || req.connection.remoteAddress;
  },
  // Handler for when limit is exceeded
  handler: (req, res) => {
    logger.warn('Rate limit exceeded', {
      ip: req.ip,
      path: req.path,
      method: req.method
    });

    res.status(429).json({
      success: false,
      message: 'Too many requests, please slow down',
      retryAfter: Math.ceil(req.rateLimit.resetTime / 1000)
    });
  },
  // Store (default: in-memory)
  // For production, use Redis store
  // store: new RedisStore({ client: redisClient })
});

/**
 * Strict rate limiter for expensive operations
 */
export const strictRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // Only 20 requests per window
  message: {
    success: false,
    message: 'Too many requests for this resource'
  },
  handler: (req, res) => {
    logger.warn('Strict rate limit exceeded', {
      ip: req.ip,
      path: req.path
    });

    res.status(429).json({
      success: false,
      message: 'Resource rate limit exceeded',
      retryAfter: Math.ceil(req.rateLimit.resetTime / 1000)
    });
  }
});

/**
 * API-specific rate limiter (higher limits)
 */
export const apiRateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 60, // 60 requests per minute
  message: {
    success: false,
    message: 'API rate limit exceeded'
  }
});

export default rateLimiter;
